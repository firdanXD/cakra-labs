-- Cakra Labs Migration 004: Least-Privilege Table, Sequence & Function Grants
-- Fixes PostgreSQL 42501 (permission denied for table) while keeping RLS enabled
-- and strictly enforced on all 15 application tables.
--
-- Safe to run after migrations 001, 002, and 003.
-- Idempotent, non-destructive: does NOT drop tables, delete data, alter columns,
-- or disable Row Level Security.

-- ---------------------------------------------------------------------------
-- 1. Schema usage
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Reset table privileges for PUBLIC, anon, and authenticated (clean slate)
-- ---------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.admin_profiles,
  public.service_categories,
  public.business_settings,
  public.clients,
  public.document_sequences,
  public.project_inquiries,
  public.quotations,
  public.quotation_items,
  public.quotation_events,
  public.invoices,
  public.invoice_items,
  public.payment_transactions,
  public.webhook_events,
  public.audit_logs,
  public.admin_notifications
FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. service_role (backend server-side only via sb_secret_*)
--    Note: service_role also bypasses RLS; never expose this key to the browser.
-- ---------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.admin_profiles,
  public.service_categories,
  public.business_settings,
  public.clients,
  public.document_sequences,
  public.project_inquiries,
  public.quotations,
  public.quotation_items,
  public.quotation_events,
  public.invoices,
  public.invoice_items,
  public.payment_transactions,
  public.webhook_events,
  public.audit_logs,
  public.admin_notifications
TO service_role;

-- Cover any PostgreSQL sequences in public schema for service_role only.
-- (Current tables use UUID gen_random_uuid() and atomic RPC document_sequences.)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- ---------------------------------------------------------------------------
-- 4. anon (public via sb_publishable_*)
--    Read-only access to active service_categories ONLY.
--    RLS policy service_categories_public_read restricts rows to is_active = true.
-- ---------------------------------------------------------------------------
GRANT SELECT ON TABLE public.service_categories TO anon;

-- ---------------------------------------------------------------------------
-- 5. authenticated (Supabase Auth users; EVERY table remains gated by RLS)
--    Non-admins and inactive admins (is_active = false) are blocked by
--    public.is_active_admin() / public.is_owner_admin() inside RLS policies.
-- ---------------------------------------------------------------------------

-- Admin profiles: self-read (id = auth.uid()), writes strictly owner-only via RLS
-- Quotations/items: full CRUD for active admins (rollback delete on item insert failure & draft edits)
-- Invoices/items: full CRUD for active admins (planned for Phase 4)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.admin_profiles,
  public.quotations,
  public.quotation_items,
  public.invoices,
  public.invoice_items
TO authenticated;

-- Service categories, business settings, and clients: no DELETE granted to authenticated
GRANT SELECT, INSERT, UPDATE ON TABLE
  public.service_categories,
  public.business_settings,
  public.clients
TO authenticated;

-- Inquiries & admin notifications: read & update only (public inserts via service_role/RPC)
GRANT SELECT, UPDATE ON TABLE
  public.project_inquiries,
  public.admin_notifications
TO authenticated;

-- Audit trail & quotation events: append-only (no UPDATE or DELETE)
GRANT SELECT, INSERT ON TABLE
  public.quotation_events,
  public.audit_logs
TO authenticated;

-- Internal sequences, payment transactions & webhook events: read-only for active admins
-- (writes strictly via SECURITY DEFINER RPC or server-side service_role)
GRANT SELECT ON TABLE
  public.document_sequences,
  public.payment_transactions,
  public.webhook_events
TO authenticated;

-- ---------------------------------------------------------------------------
-- 6. Re-assert RPC & RLS helper EXECUTE privileges (least privilege)
-- ---------------------------------------------------------------------------
-- Required when RLS evaluates service_categories_public_read (returns false for anon/non-admin/inactive)
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO anon, authenticated, service_role;

-- Owner check is only needed for authenticated admin sessions and backend
REVOKE ALL ON FUNCTION public.is_owner_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner_admin() TO authenticated, service_role;

-- Atomic document numbering: internally verifies auth.role() = 'service_role' OR is_active_admin()
REVOKE ALL ON FUNCTION public.next_document_number(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_document_number(TEXT) TO authenticated, service_role;

-- Atomic customer quotation approval/rejection: strictly server-side service_role only
REVOKE ALL ON FUNCTION public.respond_to_quotation(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_quotation(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- 7. Reload PostgREST schema cache
-- ---------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
