-- Cakra Labs Phase 3: Quotation System Enhancements
-- Additive, idempotent migration on top of 001_initial_billing_schema.sql.

-- ---------------------------------------------------------------------------
-- 1. Extend public.quotations with hashed/encrypted tokens & metadata
-- ---------------------------------------------------------------------------
ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS service_category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS service_type TEXT,
  ADD COLUMN IF NOT EXISTS quotation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS payment_scheme TEXT NOT NULL DEFAULT 'dp' CHECK (payment_scheme IN ('full', 'dp', 'milestone')),
  ADD COLUMN IF NOT EXISTS public_token_hash TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS public_token_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS public_token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS duplicated_from_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_reason TEXT;

-- Allow raw public_token to be NULL so sent quotations store only SHA-256 hash
-- (for lookup) and AES-256-GCM ciphertext (for admin re-sharing).
ALTER TABLE public.quotations
  ALTER COLUMN public_token DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_quotations_public_token_hash ON public.quotations(public_token_hash);
CREATE INDEX IF NOT EXISTS idx_quotations_quotation_date ON public.quotations(quotation_date DESC);

-- ---------------------------------------------------------------------------
-- 2. Admin notifications table (customer approval / rejection alerts)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_notifications_unread_created
  ON public.admin_notifications(is_read, created_at DESC);

ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_notifications_admin_read ON public.admin_notifications;
CREATE POLICY admin_notifications_admin_read ON public.admin_notifications
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS admin_notifications_admin_update ON public.admin_notifications;
CREATE POLICY admin_notifications_admin_update ON public.admin_notifications
  FOR UPDATE TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ---------------------------------------------------------------------------
-- 3. Atomic customer response RPC (prevents double approval / race conditions)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.respond_to_quotation(
  p_token_hash TEXT,
  p_decision TEXT,
  p_actor_name TEXT,
  p_rejected_reason TEXT,
  p_actor_ip TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_q public.quotations%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approve', 'reject') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_DECISION',
      'message', 'Keputusan tidak valid.'
    );
  END IF;

  SELECT *
  INTO v_q
  FROM public.quotations
  WHERE public_token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'NOT_FOUND',
      'message', 'Quotation tidak ditemukan atau tautan sudah tidak berlaku.'
    );
  END IF;

  IF v_q.status IN ('approved', 'rejected', 'converted') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'ALREADY_DECIDED',
      'status', v_q.status,
      'message', 'Quotation ini sudah diputuskan sebelumnya dan tidak dapat diubah kembali.'
    );
  END IF;

  IF v_q.status NOT IN ('sent', 'viewed') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_STATUS',
      'status', v_q.status,
      'message', 'Quotation ini tidak dapat direspons pada status saat ini.'
    );
  END IF;

  IF (v_q.valid_until IS NOT NULL AND v_q.valid_until < v_now)
     OR (v_q.public_token_expires_at IS NOT NULL AND v_q.public_token_expires_at < v_now) THEN
    UPDATE public.quotations
    SET status = 'expired'
    WHERE id = v_q.id;

    INSERT INTO public.quotation_events (
      quotation_id, event_type, actor_type, actor_ip, notes
    ) VALUES (
      v_q.id, 'expired', 'system', p_actor_ip, 'Quotation kedaluwarsa saat pelanggan mencoba merespons.'
    );

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'EXPIRED',
      'status', 'expired',
      'message', 'Masa berlaku quotation ini telah berakhir.'
    );
  END IF;

  IF p_decision = 'approve' THEN
    UPDATE public.quotations
    SET
      status = 'approved',
      approved_at = v_now,
      approved_by_name = p_actor_name,
      approved_by_ip = p_actor_ip
    WHERE id = v_q.id;

    INSERT INTO public.quotation_events (
      quotation_id, event_type, actor_type, actor_name, actor_ip, notes
    ) VALUES (
      v_q.id, 'approved', 'customer', p_actor_name, p_actor_ip,
      format('Quotation disetujui oleh %s.', p_actor_name)
    );

    INSERT INTO public.audit_logs (
      actor_email, action, entity_type, entity_id, metadata, ip_address
    ) VALUES (
      p_actor_name, 'quotation.approved_by_customer', 'quotation', v_q.id,
      jsonb_build_object('quotationNumber', v_q.quotation_number, 'approvedByName', p_actor_name),
      p_actor_ip
    );

    INSERT INTO public.admin_notifications (
      type, title, message, entity_type, entity_id
    ) VALUES (
      'quotation_approved',
      format('Quotation %s disetujui', v_q.quotation_number),
      format('%s menyetujui penawaran untuk proyek "%s".', p_actor_name, v_q.project_name),
      'quotation',
      v_q.id
    );

    IF v_q.inquiry_id IS NOT NULL THEN
      UPDATE public.project_inquiries
      SET status = 'approved'
      WHERE id = v_q.inquiry_id
        AND status IN ('new', 'reviewing', 'quotation_draft', 'quotation_sent');
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'APPROVED',
      'status', 'approved',
      'quotation_number', v_q.quotation_number,
      'approved_at', v_now,
      'approved_by_name', p_actor_name
    );
  ELSE
    UPDATE public.quotations
    SET
      status = 'rejected',
      rejected_at = v_now,
      rejected_reason = p_rejected_reason
    WHERE id = v_q.id;

    INSERT INTO public.quotation_events (
      quotation_id, event_type, actor_type, actor_name, actor_ip, notes
    ) VALUES (
      v_q.id, 'rejected', 'customer', 'Pelanggan', p_actor_ip,
      COALESCE(p_rejected_reason, 'Quotation ditolak oleh pelanggan.')
    );

    INSERT INTO public.audit_logs (
      actor_email, action, entity_type, entity_id, metadata, ip_address
    ) VALUES (
      'customer', 'quotation.rejected_by_customer', 'quotation', v_q.id,
      jsonb_build_object('quotationNumber', v_q.quotation_number, 'rejectedReason', p_rejected_reason),
      p_actor_ip
    );

    INSERT INTO public.admin_notifications (
      type, title, message, entity_type, entity_id
    ) VALUES (
      'quotation_rejected',
      format('Quotation %s ditolak', v_q.quotation_number),
      format('Pelanggan menolak penawaran untuk proyek "%s".', v_q.project_name),
      'quotation',
      v_q.id
    );

    IF v_q.inquiry_id IS NOT NULL THEN
      UPDATE public.project_inquiries
      SET status = 'rejected'
      WHERE id = v_q.inquiry_id
        AND status IN ('new', 'reviewing', 'quotation_draft', 'quotation_sent');
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'REJECTED',
      'status', 'rejected',
      'quotation_number', v_q.quotation_number,
      'rejected_at', v_now,
      'rejected_reason', p_rejected_reason
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_quotation(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_quotation(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
