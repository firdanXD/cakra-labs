-- Cakra Labs Quotation, Invoice & Midtrans Billing Schema
-- Run in Supabase SQL Editor or via Supabase CLI migrations.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Helper: updated_at trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. admin_profiles
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_admin_profiles_updated_at ON public.admin_profiles;
CREATE TRIGGER trg_admin_profiles_updated_at
  BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper: check if current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'owner'
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. service_categories
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  starting_price_idr BIGINT CHECK (starting_price_idr IS NULL OR starting_price_idr >= 0),
  price_range_label TEXT,
  price_confirmed BOOLEAN NOT NULL DEFAULT false,
  estimated_duration TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_service_categories_updated_at ON public.service_categories;
CREATE TRIGGER trg_service_categories_updated_at
  BEFORE UPDATE ON public.service_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. business_settings (single row: id = 'default')
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  company_name TEXT NOT NULL DEFAULT 'Cakra Labs',
  company_tagline TEXT,
  company_email TEXT,
  company_whatsapp TEXT DEFAULT '6285181615314',
  company_address TEXT,
  tax_id TEXT,
  default_tax_enabled BOOLEAN NOT NULL DEFAULT false,
  default_tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (default_tax_rate >= 0 AND default_tax_rate <= 100),
  default_dp_percentage INT NOT NULL DEFAULT 30 CHECK (default_dp_percentage BETWEEN 0 AND 100),
  default_quotation_validity_days INT NOT NULL DEFAULT 14 CHECK (default_quotation_validity_days > 0),
  default_quotation_terms TEXT,
  default_invoice_terms TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_business_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_business_settings_updated_at
  BEFORE UPDATE ON public.business_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. clients
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  company_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  tax_id TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. document_sequences & atomic generator
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.document_sequences (
  doc_type TEXT NOT NULL CHECK (doc_type IN ('inquiry', 'quotation', 'invoice')),
  year INT NOT NULL,
  last_number INT NOT NULL DEFAULT 0,
  PRIMARY KEY (doc_type, year)
);

CREATE OR REPLACE FUNCTION public.next_document_number(p_doc_type TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_year INT := EXTRACT(YEAR FROM NOW())::INT;
  v_next INT;
  v_prefix TEXT;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized to generate document numbers'
      USING ERRCODE = '42501';
  END IF;

  CASE p_doc_type
    WHEN 'inquiry' THEN v_prefix := 'INQ';
    WHEN 'quotation' THEN v_prefix := 'QT';
    WHEN 'invoice' THEN v_prefix := 'INV';
    ELSE
      RAISE EXCEPTION 'Invalid document type: %', p_doc_type
        USING ERRCODE = '22023';
  END CASE;

  INSERT INTO public.document_sequences (doc_type, year, last_number)
  VALUES (p_doc_type, v_year, 1)
  ON CONFLICT (doc_type, year)
  DO UPDATE SET last_number = public.document_sequences.last_number + 1
  RETURNING last_number INTO v_next;

  RETURN format('%s-%s-%s', v_prefix, v_year, LPAD(v_next::TEXT, 4, '0'));
END;
$$;

REVOKE ALL ON FUNCTION public.next_document_number(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_document_number(TEXT) TO service_role, authenticated;

-- ---------------------------------------------------------------------------
-- 6. project_inquiries
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_number TEXT UNIQUE NOT NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  service_category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  company_name TEXT,
  service_type TEXT NOT NULL,
  project_description TEXT NOT NULL,
  required_features TEXT,
  reference_url TEXT,
  estimated_budget TEXT,
  target_completion TEXT,
  additional_notes TEXT,
  internal_notes TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (
    status IN (
      'new',
      'reviewing',
      'quotation_draft',
      'quotation_sent',
      'approved',
      'rejected',
      'cancelled'
    )
  ),
  source TEXT NOT NULL DEFAULT 'website',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_project_inquiries_updated_at ON public.project_inquiries;
CREATE TRIGGER trg_project_inquiries_updated_at
  BEFORE UPDATE ON public.project_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. quotations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_number TEXT UNIQUE NOT NULL,
  public_token TEXT UNIQUE NOT NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  inquiry_id UUID REFERENCES public.project_inquiries(id) ON DELETE SET NULL,
  project_name TEXT NOT NULL,
  scope_description TEXT,
  currency TEXT NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  subtotal_idr BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_idr >= 0),
  discount_idr BIGINT NOT NULL DEFAULT 0 CHECK (discount_idr >= 0),
  tax_enabled BOOLEAN NOT NULL DEFAULT false,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  tax_idr BIGINT NOT NULL DEFAULT 0 CHECK (tax_idr >= 0),
  total_idr BIGINT NOT NULL DEFAULT 0 CHECK (total_idr >= 0),
  estimated_duration TEXT,
  terms_and_conditions TEXT,
  customer_notes TEXT,
  internal_notes TEXT,
  valid_until TIMESTAMPTZ,
  dp_percentage INT NOT NULL DEFAULT 30 CHECK (dp_percentage BETWEEN 0 AND 100),
  payment_terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'sent',
      'viewed',
      'approved',
      'rejected',
      'expired',
      'cancelled',
      'converted'
    )
  ),
  sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  approved_by_name TEXT,
  approved_by_ip TEXT,
  rejected_at TIMESTAMPTZ,
  rejected_reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_quotations_updated_at ON public.quotations;
CREATE TRIGGER trg_quotations_updated_at
  BEFORE UPDATE ON public.quotations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. quotation_items
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  sort_order INT NOT NULL DEFAULT 0,
  item_name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit TEXT NOT NULL DEFAULT 'paket',
  unit_price_idr BIGINT NOT NULL CHECK (unit_price_idr >= 0),
  line_total_idr BIGINT NOT NULL CHECK (line_total_idr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 9. quotation_events
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quotation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'customer', 'system')),
  actor_name TEXT,
  actor_ip TEXT,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 10. invoices
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  public_token TEXT UNIQUE NOT NULL,
  quotation_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  invoice_type TEXT NOT NULL DEFAULT 'full' CHECK (invoice_type IN ('full', 'dp', 'milestone', 'final')),
  milestone_label TEXT,
  project_name TEXT NOT NULL,
  description TEXT,
  currency TEXT NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  subtotal_idr BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_idr >= 0),
  discount_idr BIGINT NOT NULL DEFAULT 0 CHECK (discount_idr >= 0),
  tax_enabled BOOLEAN NOT NULL DEFAULT false,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  tax_idr BIGINT NOT NULL DEFAULT 0 CHECK (tax_idr >= 0),
  total_idr BIGINT NOT NULL DEFAULT 0 CHECK (total_idr >= 0),
  paid_idr BIGINT NOT NULL DEFAULT 0 CHECK (paid_idr >= 0),
  remaining_idr BIGINT GENERATED ALWAYS AS (GREATEST(total_idr - paid_idr, 0)) STORED,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'unpaid',
      'pending',
      'partially_paid',
      'paid',
      'overdue',
      'cancelled',
      'expired'
    )
  ),
  issued_at TIMESTAMPTZ,
  due_date TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  notes TEXT,
  terms_and_conditions TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 11. invoice_items
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  sort_order INT NOT NULL DEFAULT 0,
  item_name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit TEXT NOT NULL DEFAULT 'paket',
  unit_price_idr BIGINT NOT NULL CHECK (unit_price_idr >= 0),
  line_total_idr BIGINT NOT NULL CHECK (line_total_idr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 12. payment_transactions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL DEFAULT 'midtrans',
  order_id TEXT UNIQUE NOT NULL,
  snap_token TEXT,
  snap_redirect_url TEXT,
  midtrans_transaction_id TEXT,
  payment_type TEXT,
  gross_amount_idr BIGINT NOT NULL CHECK (gross_amount_idr > 0),
  transaction_status TEXT NOT NULL DEFAULT 'created' CHECK (
    transaction_status IN (
      'created',
      'pending',
      'settlement',
      'capture',
      'deny',
      'cancel',
      'expire',
      'refund',
      'partial_refund',
      'failure'
    )
  ),
  fraud_status TEXT,
  status_code TEXT,
  transaction_time TIMESTAMPTZ,
  settlement_time TIMESTAMPTZ,
  expiry_time TIMESTAMPTZ,
  raw_snap_response JSONB,
  raw_notification JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_payment_transactions_updated_at ON public.payment_transactions;
CREATE TRIGGER trg_payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 13. webhook_events (idempotency & audit log)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'midtrans',
  idempotency_key TEXT UNIQUE NOT NULL,
  order_id TEXT,
  transaction_id TEXT,
  transaction_status TEXT,
  status_code TEXT,
  gross_amount TEXT,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  processed BOOLEAN NOT NULL DEFAULT false,
  processing_result TEXT,
  error_message TEXT,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- 14. audit_logs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_clients_email ON public.clients(email);
CREATE INDEX IF NOT EXISTS idx_project_inquiries_status_created ON public.project_inquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_inquiries_client_id ON public.project_inquiries(client_id);
CREATE INDEX IF NOT EXISTS idx_quotations_public_token ON public.quotations(public_token);
CREATE INDEX IF NOT EXISTS idx_quotations_status_created ON public.quotations(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotations_client_id ON public.quotations(client_id);
CREATE INDEX IF NOT EXISTS idx_quotations_inquiry_id ON public.quotations(inquiry_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_sort ON public.quotation_items(quotation_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_quotation_events_quotation_created ON public.quotation_events(quotation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_public_token ON public.invoices(public_token);
CREATE INDEX IF NOT EXISTS idx_invoices_quotation_id ON public.invoices(quotation_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status_due_date ON public.invoices(status, due_date);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_sort ON public.invoice_items(invoice_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_invoice_created ON public.payment_transactions(invoice_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_order_id ON public.payment_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_order_received ON public.webhook_events(order_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_created ON public.audit_logs(entity_type, entity_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------------
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- admin_profiles: users can read their own profile; owners can manage all
DROP POLICY IF EXISTS admin_profiles_self_read ON public.admin_profiles;
CREATE POLICY admin_profiles_self_read ON public.admin_profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_owner_admin());

DROP POLICY IF EXISTS admin_profiles_owner_manage ON public.admin_profiles;
CREATE POLICY admin_profiles_owner_manage ON public.admin_profiles
  FOR ALL TO authenticated
  USING (public.is_owner_admin())
  WITH CHECK (public.is_owner_admin());

-- service_categories: public can read active categories; active admins manage all
DROP POLICY IF EXISTS service_categories_public_read ON public.service_categories;
CREATE POLICY service_categories_public_read ON public.service_categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_active_admin());

DROP POLICY IF EXISTS service_categories_admin_manage ON public.service_categories;
CREATE POLICY service_categories_admin_manage ON public.service_categories
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- business_settings: active admins only
DROP POLICY IF EXISTS business_settings_admin_manage ON public.business_settings;
CREATE POLICY business_settings_admin_manage ON public.business_settings
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- clients: active admins only
DROP POLICY IF EXISTS clients_admin_manage ON public.clients;
CREATE POLICY clients_admin_manage ON public.clients
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- document_sequences: active admins read-only (writes go through SECURITY DEFINER RPC or service_role)
DROP POLICY IF EXISTS document_sequences_admin_read ON public.document_sequences;
CREATE POLICY document_sequences_admin_read ON public.document_sequences
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

-- project_inquiries: active admins only (public submissions go through server API with service_role)
DROP POLICY IF EXISTS project_inquiries_admin_manage ON public.project_inquiries;
CREATE POLICY project_inquiries_admin_manage ON public.project_inquiries
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- quotations, items, events: active admins only (public token access goes through server API)
DROP POLICY IF EXISTS quotations_admin_manage ON public.quotations;
CREATE POLICY quotations_admin_manage ON public.quotations
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS quotation_items_admin_manage ON public.quotation_items;
CREATE POLICY quotation_items_admin_manage ON public.quotation_items
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS quotation_events_admin_read ON public.quotation_events;
CREATE POLICY quotation_events_admin_read ON public.quotation_events
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS quotation_events_admin_insert ON public.quotation_events;
CREATE POLICY quotation_events_admin_insert ON public.quotation_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

-- invoices & items: active admins only (public token access goes through server API)
DROP POLICY IF EXISTS invoices_admin_manage ON public.invoices;
CREATE POLICY invoices_admin_manage ON public.invoices
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS invoice_items_admin_manage ON public.invoice_items;
CREATE POLICY invoice_items_admin_manage ON public.invoice_items
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- payment_transactions: active admins can read only (writes go through server/webhook service_role)
DROP POLICY IF EXISTS payment_transactions_admin_read ON public.payment_transactions;
CREATE POLICY payment_transactions_admin_read ON public.payment_transactions
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

-- webhook_events: active admins can read only (writes go through webhook service_role)
DROP POLICY IF EXISTS webhook_events_admin_read ON public.webhook_events;
CREATE POLICY webhook_events_admin_read ON public.webhook_events
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

-- audit_logs: active admins can read/insert only
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS audit_logs_admin_insert ON public.audit_logs;
CREATE POLICY audit_logs_admin_insert ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());
