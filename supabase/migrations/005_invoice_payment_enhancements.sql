-- Cakra Labs Migration 005: Invoice, Payment Transactions & Midtrans Webhook
-- Additive, idempotent, non-destructive migration on top of 001–004.
-- Does NOT drop tables, delete existing data, or disable RLS.

-- ---------------------------------------------------------------------------
-- 1. Extend public.invoices with token hashing/encryption, scheme, and lifecycle
-- ---------------------------------------------------------------------------
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS payment_scheme TEXT NOT NULL DEFAULT 'full'
    CHECK (payment_scheme IN ('full', 'dp', 'milestone')),
  ADD COLUMN IF NOT EXISTS dp_percentage INT
    CHECK (dp_percentage IS NULL OR dp_percentage BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS payment_terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS public_token_hash TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS public_token_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS public_token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_reason TEXT;

-- Never store plaintext public tokens once hashed/encrypted
ALTER TABLE public.invoices
  ALTER COLUMN public_token DROP NOT NULL;

-- Expand status CHECK constraint to include 'sent' (idempotent, single-column status constraint only)
DO $$
DECLARE
  v_con RECORD;
BEGIN
  FOR v_con IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    JOIN pg_attribute a
      ON a.attrelid = t.oid
     AND a.attname = 'status'
     AND NOT a.attisdropped
    WHERE n.nspname = 'public'
      AND t.relname = 'invoices'
      AND c.contype = 'c'
      AND c.conkey = ARRAY[a.attnum]
      AND (
        c.conname = 'invoices_status_check'
        OR pg_get_constraintdef(c.oid) ~* '^CHECK\s*\(\s*\(?\s*status\s*=\s*ANY\s*\('
      )
  LOOP
    EXECUTE format('ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;
END;
$$;

ALTER TABLE public.invoices
  DROP CONSTRAINT IF EXISTS invoices_status_check;

ALTER TABLE public.invoices
  ADD CONSTRAINT invoices_status_check CHECK (
    status IN (
      'draft',
      'sent',
      'unpaid',
      'pending',
      'partially_paid',
      'paid',
      'overdue',
      'cancelled',
      'expired'
    )
  );

CREATE INDEX IF NOT EXISTS idx_invoices_public_token_hash
  ON public.invoices(public_token_hash);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_date
  ON public.invoices(invoice_date DESC);

-- ---------------------------------------------------------------------------
-- 2. Extend public.business_settings with payment_instructions (rekening/metode)
-- ---------------------------------------------------------------------------
ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS payment_instructions TEXT;

-- ---------------------------------------------------------------------------
-- 3. Extend public.payment_transactions with term label, idempotency & refund tracking
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS payment_term_label TEXT,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS refunded_amount_idr BIGINT NOT NULL DEFAULT 0
    CHECK (refunded_amount_idr >= 0);

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_refunded_lte_gross_check;

ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_refunded_lte_gross_check
  CHECK (refunded_amount_idr >= 0 AND refunded_amount_idr <= gross_amount_idr);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_invoice_status
  ON public.payment_transactions(invoice_id, transaction_status);

-- ---------------------------------------------------------------------------
-- 4. Create public.invoice_events (status history & payment trail)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'customer', 'midtrans', 'system')),
  actor_name TEXT,
  actor_ip TEXT,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoice_events_invoice_created
  ON public.invoice_events(invoice_id, created_at DESC);

ALTER TABLE public.invoice_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS invoice_events_admin_read ON public.invoice_events;
CREATE POLICY invoice_events_admin_read ON public.invoice_events
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS invoice_events_admin_insert ON public.invoice_events;
CREATE POLICY invoice_events_admin_insert ON public.invoice_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

-- Least-privilege table grants matching migration 004
REVOKE ALL ON TABLE public.invoice_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.invoice_events TO service_role;
GRANT SELECT, INSERT ON TABLE public.invoice_events TO authenticated;

-- ---------------------------------------------------------------------------
-- 5. Atomic Midtrans webhook processor RPC (service_role only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_midtrans_webhook(
  p_idempotency_key TEXT,
  p_order_id TEXT,
  p_transaction_id TEXT,
  p_transaction_status TEXT,
  p_fraud_status TEXT,
  p_status_code TEXT,
  p_payment_type TEXT,
  p_gross_amount_text TEXT,
  p_gross_amount_idr BIGINT,
  p_transaction_time TIMESTAMPTZ,
  p_settlement_time TIMESTAMPTZ,
  p_expiry_time TIMESTAMPTZ,
  p_payload JSONB,
  p_refund_amount_idr BIGINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing_webhook public.webhook_events%ROWTYPE;
  v_webhook_id UUID;
  v_tx public.payment_transactions%ROWTYPE;
  v_inv public.invoices%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
  v_current_is_paid BOOLEAN;
  v_incoming_is_paid BOOLEAN;
  v_new_refunded_idr BIGINT;
  v_new_tx_status TEXT;
  v_paid_idr BIGINT;
  v_new_inv_status TEXT;
  v_is_inactive_invoice BOOLEAN;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  -- Validate required identifiers & positive amount before persisting webhook event
  IF p_idempotency_key IS NULL OR BTRIM(p_idempotency_key) = ''
     OR p_order_id IS NULL OR BTRIM(p_order_id) = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_INPUT',
      'message', 'Parameter webhook wajib tidak lengkap.'
    );
  END IF;

  IF p_gross_amount_idr IS NULL OR p_gross_amount_idr <= 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_AMOUNT',
      'message', 'Nominal pembayaran tidak valid.'
    );
  END IF;

  -- Concurrency-safe atomic idempotency insert
  INSERT INTO public.webhook_events (
    provider,
    idempotency_key,
    order_id,
    transaction_id,
    transaction_status,
    status_code,
    gross_amount,
    signature_valid,
    processed,
    payload,
    received_at
  ) VALUES (
    'midtrans',
    p_idempotency_key,
    p_order_id,
    p_transaction_id,
    p_transaction_status,
    p_status_code,
    p_gross_amount_text,
    true,
    false,
    COALESCE(p_payload, '{}'::jsonb),
    v_now
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_webhook_id;

  IF v_webhook_id IS NULL THEN
    SELECT *
    INTO v_existing_webhook
    FROM public.webhook_events
    WHERE idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF FOUND AND v_existing_webhook.processed THEN
      RETURN jsonb_build_object(
        'ok', true,
        'code', 'DUPLICATE_IGNORED',
        'order_id', p_order_id,
        'transaction_status', p_transaction_status
      );
    END IF;

    v_webhook_id := v_existing_webhook.id;
  END IF;

  -- Explicit Midtrans webhook status whitelist (excludes internal-only 'created')
  IF p_transaction_status IS NULL OR p_transaction_status NOT IN (
    'pending',
    'settlement',
    'capture',
    'deny',
    'cancel',
    'expire',
    'refund',
    'partial_refund',
    'failure'
  ) THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'INVALID_STATUS',
      error_message = format(
        'Status transaksi webhook tidak valid: %s.',
        COALESCE(p_transaction_status, 'NULL')
      ),
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_STATUS',
      'message', 'Status transaksi tidak valid.'
    );
  END IF;

  -- Lock transaction row
  SELECT *
  INTO v_tx
  FROM public.payment_transactions
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'ORDER_NOT_FOUND',
      error_message = 'Order ID tidak ditemukan pada payment_transactions.',
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'ORDER_NOT_FOUND',
      'message', 'Order ID tidak ditemukan.'
    );
  END IF;

  -- Lock invoice row
  SELECT *
  INTO v_inv
  FROM public.invoices
  WHERE id = v_tx.invoice_id
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'INVOICE_NOT_FOUND',
      error_message = 'Invoice terkait transaksi tidak ditemukan.',
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVOICE_NOT_FOUND',
      'message', 'Invoice terkait transaksi tidak ditemukan.'
    );
  END IF;

  -- Strict amount validation against database record
  IF p_gross_amount_idr IS DISTINCT FROM v_tx.gross_amount_idr THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'AMOUNT_MISMATCH',
      error_message = format(
        'Nominal webhook (%s) tidak sesuai transaksi DB (%s).',
        p_gross_amount_idr,
        v_tx.gross_amount_idr
      ),
      processed_at = v_now
    WHERE id = v_webhook_id;

    INSERT INTO public.audit_logs (
      actor_email, action, entity_type, entity_id, metadata
    ) VALUES (
      'midtrans',
      'payment.amount_mismatch',
      'invoice',
      v_inv.id,
      jsonb_build_object(
        'orderId', p_order_id,
        'expectedIdr', v_tx.gross_amount_idr,
        'receivedIdr', p_gross_amount_idr
      )
    );

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'AMOUNT_MISMATCH',
      'message', 'Nominal pembayaran tidak sesuai.'
    );
  END IF;

  v_current_is_paid :=
    v_tx.transaction_status = 'settlement'
    OR (v_tx.transaction_status = 'capture' AND COALESCE(v_tx.fraud_status, 'accept') = 'accept');

  v_incoming_is_paid :=
    p_transaction_status = 'settlement'
    OR (p_transaction_status = 'capture' AND COALESCE(p_fraud_status, 'accept') = 'accept');

  -- Terminal refund protection: full refund can NEVER transition back to any other status
  IF v_tx.transaction_status = 'refund' THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'DOWNGRADE_IGNORED',
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'DOWNGRADE_IGNORED',
      'order_id', p_order_id,
      'transaction_status', v_tx.transaction_status,
      'invoice_status', v_inv.status,
      'refunded_amount_idr', COALESCE(v_tx.refunded_amount_idr, 0)
    );
  END IF;

  -- Partial refund protection: cannot regress back to settlement, capture, pending, or failure
  IF v_tx.transaction_status = 'partial_refund'
     AND p_transaction_status NOT IN ('partial_refund', 'refund') THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'DOWNGRADE_IGNORED',
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'DOWNGRADE_IGNORED',
      'order_id', p_order_id,
      'transaction_status', v_tx.transaction_status,
      'invoice_status', v_inv.status,
      'refunded_amount_idr', COALESCE(v_tx.refunded_amount_idr, 0)
    );
  END IF;

  -- Never downgrade a finalized paid/settled transaction or regress terminal states on late webhooks.
  IF (
    v_current_is_paid
    AND NOT v_incoming_is_paid
    AND p_transaction_status NOT IN ('refund', 'partial_refund')
  ) OR (
    v_tx.transaction_status = 'settlement'
    AND p_transaction_status = 'capture'
  ) OR (
    v_tx.transaction_status = 'capture'
    AND p_transaction_status = 'pending'
  ) OR (
    v_tx.transaction_status IN ('deny', 'cancel', 'expire', 'failure')
    AND p_transaction_status = 'pending'
  ) THEN
    UPDATE public.webhook_events
    SET
      processed = true,
      processing_result = 'DOWNGRADE_IGNORED',
      processed_at = v_now
    WHERE id = v_webhook_id;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'DOWNGRADE_IGNORED',
      'order_id', p_order_id,
      'transaction_status', v_tx.transaction_status,
      'invoice_status', v_inv.status,
      'refunded_amount_idr', COALESCE(v_tx.refunded_amount_idr, 0)
    );
  END IF;

  -- Strict refund amount validation and monotonic cumulative refund handling
  IF p_transaction_status = 'partial_refund' THEN
    IF p_refund_amount_idr IS NULL
       OR p_refund_amount_idr <= 0
       OR p_refund_amount_idr > v_tx.gross_amount_idr THEN
      UPDATE public.webhook_events
      SET
        processed = true,
        processing_result = 'INVALID_REFUND_AMOUNT',
        error_message = format(
          'Nominal partial refund (%s) tidak valid untuk transaksi gross (%s).',
          COALESCE(p_refund_amount_idr::TEXT, 'NULL'),
          v_tx.gross_amount_idr
        ),
        processed_at = v_now
      WHERE id = v_webhook_id;

      INSERT INTO public.audit_logs (
        actor_email, action, entity_type, entity_id, metadata
      ) VALUES (
        'midtrans',
        'payment.invalid_refund_amount',
        'invoice',
        v_inv.id,
        jsonb_build_object(
          'orderId', p_order_id,
          'transactionStatus', p_transaction_status,
          'grossAmountIdr', v_tx.gross_amount_idr,
          'refundAmountIdr', p_refund_amount_idr
        )
      );

      RETURN jsonb_build_object(
        'ok', false,
        'code', 'INVALID_REFUND_AMOUNT',
        'message', 'Nominal partial refund tidak valid atau tidak tersedia dari Midtrans.'
      );
    END IF;

    IF v_tx.transaction_status = 'partial_refund'
       AND p_refund_amount_idr <= COALESCE(v_tx.refunded_amount_idr, 0) THEN
      UPDATE public.webhook_events
      SET
        processed = true,
        processing_result = 'DOWNGRADE_IGNORED',
        processed_at = v_now
      WHERE id = v_webhook_id;

      RETURN jsonb_build_object(
        'ok', true,
        'code', 'DOWNGRADE_IGNORED',
        'order_id', p_order_id,
        'transaction_status', v_tx.transaction_status,
        'invoice_status', v_inv.status,
        'refunded_amount_idr', COALESCE(v_tx.refunded_amount_idr, 0)
      );
    END IF;

    v_new_refunded_idr := p_refund_amount_idr;
    v_new_tx_status := CASE
      WHEN v_new_refunded_idr >= v_tx.gross_amount_idr THEN 'refund'
      ELSE 'partial_refund'
    END;
  ELSIF p_transaction_status = 'refund' THEN
    IF p_refund_amount_idr IS NOT NULL
       AND (p_refund_amount_idr <= 0 OR p_refund_amount_idr > v_tx.gross_amount_idr) THEN
      UPDATE public.webhook_events
      SET
        processed = true,
        processing_result = 'INVALID_REFUND_AMOUNT',
        error_message = format(
          'Nominal refund (%s) tidak valid untuk transaksi gross (%s).',
          p_refund_amount_idr,
          v_tx.gross_amount_idr
        ),
        processed_at = v_now
      WHERE id = v_webhook_id;

      INSERT INTO public.audit_logs (
        actor_email, action, entity_type, entity_id, metadata
      ) VALUES (
        'midtrans',
        'payment.invalid_refund_amount',
        'invoice',
        v_inv.id,
        jsonb_build_object(
          'orderId', p_order_id,
          'transactionStatus', p_transaction_status,
          'grossAmountIdr', v_tx.gross_amount_idr,
          'refundAmountIdr', p_refund_amount_idr
        )
      );

      RETURN jsonb_build_object(
        'ok', false,
        'code', 'INVALID_REFUND_AMOUNT',
        'message', 'Nominal refund tidak valid.'
      );
    END IF;

    v_new_refunded_idr := v_tx.gross_amount_idr;
    v_new_tx_status := 'refund';
  ELSE
    v_new_refunded_idr := COALESCE(v_tx.refunded_amount_idr, 0);
    v_new_tx_status := p_transaction_status;
  END IF;

  -- Update payment transaction
  UPDATE public.payment_transactions
  SET
    midtrans_transaction_id = COALESCE(p_transaction_id, midtrans_transaction_id),
    payment_type = COALESCE(p_payment_type, payment_type),
    transaction_status = v_new_tx_status,
    fraud_status = COALESCE(p_fraud_status, fraud_status),
    status_code = COALESCE(p_status_code, status_code),
    refunded_amount_idr = v_new_refunded_idr,
    transaction_time = COALESCE(p_transaction_time, transaction_time),
    settlement_time = CASE
      WHEN v_incoming_is_paid OR v_new_tx_status IN ('partial_refund', 'refund')
        THEN COALESCE(p_settlement_time, settlement_time, v_now)
      ELSE settlement_time
    END,
    expiry_time = COALESCE(p_expiry_time, expiry_time),
    raw_notification = p_payload
  WHERE id = v_tx.id;

  -- Recompute authoritative net paid for invoice across ALL transactions:
  -- partial_refund contributes (gross_amount_idr - refunded_amount_idr), NOT 0.
  SELECT COALESCE(
    SUM(
      CASE
        WHEN transaction_status = 'settlement'
          OR (transaction_status = 'capture' AND COALESCE(fraud_status, 'accept') = 'accept')
          OR transaction_status = 'partial_refund'
          THEN GREATEST(gross_amount_idr - COALESCE(refunded_amount_idr, 0), 0)
        ELSE 0
      END
    ),
    0
  )::BIGINT
  INTO v_paid_idr
  FROM public.payment_transactions
  WHERE invoice_id = v_inv.id;

  v_is_inactive_invoice := v_inv.status IN ('cancelled', 'draft');

  -- Compute new invoice status deterministically
  IF v_is_inactive_invoice THEN
    -- Keep cancelled/draft status intact while still updating paid_idr for audit & reconciliation
    v_new_inv_status := v_inv.status;
  ELSIF v_paid_idr >= v_inv.total_idr AND v_inv.total_idr > 0 THEN
    v_new_inv_status := 'paid';
  ELSIF v_paid_idr > 0 THEN
    v_new_inv_status := 'partially_paid';
  ELSIF v_inv.status = 'paid' AND v_new_tx_status NOT IN ('refund', 'partial_refund') THEN
    v_new_inv_status := 'paid';
  ELSIF v_inv.status IN ('paid', 'partially_paid') AND v_new_tx_status IN ('refund', 'partial_refund') THEN
    v_new_inv_status := CASE
      WHEN v_inv.due_date IS NOT NULL AND v_inv.due_date < v_now THEN 'overdue'
      ELSE 'unpaid'
    END;
  ELSIF v_new_tx_status = 'pending' AND v_inv.status IN ('sent', 'unpaid', 'overdue', 'pending') THEN
    v_new_inv_status := 'pending';
  ELSIF v_new_tx_status IN ('expire', 'deny', 'cancel', 'failure') AND v_inv.status IN ('pending', 'sent', 'unpaid') THEN
    v_new_inv_status := CASE
      WHEN v_inv.due_date IS NOT NULL AND v_inv.due_date < v_now THEN 'overdue'
      ELSE 'unpaid'
    END;
  ELSE
    v_new_inv_status := v_inv.status;
  END IF;

  UPDATE public.invoices
  SET
    paid_idr = v_paid_idr,
    status = v_new_inv_status,
    paid_at = CASE
      WHEN v_new_inv_status = 'paid' THEN COALESCE(paid_at, p_settlement_time, v_now)
      WHEN v_new_inv_status IN ('partially_paid', 'unpaid', 'overdue')
           AND v_new_tx_status IN ('refund', 'partial_refund')
        THEN NULL
      ELSE paid_at
    END
  WHERE id = v_inv.id;

  INSERT INTO public.invoice_events (
    invoice_id,
    event_type,
    actor_type,
    actor_name,
    notes,
    metadata
  ) VALUES (
    v_inv.id,
    CASE
      WHEN v_is_inactive_invoice AND v_incoming_is_paid THEN 'payment_on_cancelled_invoice'
      ELSE format('payment_%s', v_new_tx_status)
    END,
    'midtrans',
    'Midtrans Webhook',
    CASE
      WHEN v_is_inactive_invoice AND v_incoming_is_paid THEN
        format('PERINGATAN: Pembayaran %s diterima untuk invoice berstatus %s (%s). Perlu rekonsiliasi/refund.', p_order_id, v_inv.status, COALESCE(p_payment_type, '-'))
      ELSE
        format('Transaksi %s berstatus %s (%s).', p_order_id, v_new_tx_status, COALESCE(p_payment_type, '-'))
    END,
    jsonb_build_object(
      'orderId', p_order_id,
      'transactionStatus', v_new_tx_status,
      'fraudStatus', p_fraud_status,
      'grossAmountIdr', p_gross_amount_idr,
      'refundedAmountIdr', v_new_refunded_idr,
      'invoiceStatusBefore', v_inv.status,
      'invoiceStatusAfter', v_new_inv_status,
      'paidIdrAfter', v_paid_idr
    )
  );

  INSERT INTO public.audit_logs (
    actor_email,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    'midtrans',
    CASE
      WHEN v_is_inactive_invoice AND v_incoming_is_paid THEN 'payment.received_on_cancelled_invoice'
      ELSE format('payment.%s', v_new_tx_status)
    END,
    'invoice',
    v_inv.id,
    jsonb_build_object(
      'invoiceNumber', v_inv.invoice_number,
      'orderId', p_order_id,
      'paymentType', p_payment_type,
      'grossAmountIdr', p_gross_amount_idr,
      'refundedAmountIdr', v_new_refunded_idr,
      'invoiceStatusBefore', v_inv.status,
      'invoiceStatusAfter', v_new_inv_status,
      'paidIdrAfter', v_paid_idr
    )
  );

  IF v_incoming_is_paid AND NOT v_current_is_paid THEN
    IF v_is_inactive_invoice THEN
      INSERT INTO public.admin_notifications (
        type, title, message, entity_type, entity_id
      ) VALUES (
        'payment_reconciliation_required',
        format('Rekonsiliasi diperlukan — %s', v_inv.invoice_number),
        format('Pembayaran %s sebesar Rp%s diterima pada invoice berstatus %s. Segera tinjau atau lakukan refund.', p_order_id, p_gross_amount_idr, v_inv.status),
        'invoice',
        v_inv.id
      );
    ELSE
      INSERT INTO public.admin_notifications (
        type, title, message, entity_type, entity_id
      ) VALUES (
        'payment_received',
        format('Pembayaran diterima — %s', v_inv.invoice_number),
        format('Transaksi %s sebesar Rp%s telah terverifikasi (%s).', p_order_id, p_gross_amount_idr, v_new_inv_status),
        'invoice',
        v_inv.id
      );
    END IF;
  ELSIF NOT v_is_inactive_invoice AND v_new_tx_status IN ('refund', 'partial_refund') THEN
    INSERT INTO public.admin_notifications (
      type, title, message, entity_type, entity_id
    ) VALUES (
      'payment_refunded',
      format('Refund transaksi — %s', v_inv.invoice_number),
      format('Transaksi %s berstatus %s dengan akumulasi refund Rp%s (status invoice: %s).', p_order_id, v_new_tx_status, v_new_refunded_idr, v_new_inv_status),
      'invoice',
      v_inv.id
    );
  END IF;

  UPDATE public.webhook_events
  SET
    processed = true,
    processing_result = CASE
      WHEN v_is_inactive_invoice AND v_incoming_is_paid THEN 'RECONCILIATION_REQUIRED'
      ELSE 'PROCESSED'
    END,
    processed_at = v_now
  WHERE id = v_webhook_id;

  RETURN jsonb_build_object(
    'ok', true,
    'code', CASE
      WHEN v_is_inactive_invoice AND v_incoming_is_paid THEN 'RECONCILIATION_REQUIRED'
      ELSE 'PROCESSED'
    END,
    'order_id', p_order_id,
    'transaction_status', v_new_tx_status,
    'invoice_number', v_inv.invoice_number,
    'invoice_status', v_new_inv_status,
    'paid_idr', v_paid_idr,
    'refunded_amount_idr', v_new_refunded_idr
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_midtrans_webhook(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, BIGINT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.process_midtrans_webhook(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, BIGINT
) TO service_role;

-- ---------------------------------------------------------------------------
-- 6. Reload PostgREST schema cache
-- ---------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
