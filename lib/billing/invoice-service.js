import "server-only";

import { validatePublicInvoiceAccess } from "@/lib/billing/invoice-logic";
import { hashPublicToken, isValidPublicToken } from "@/lib/billing/tokens";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function ensureAccessColumns(select) {
  const trimmed = String(select || "*").trim();
  if (trimmed === "*") return "*";
  const fields = new Set(
    trimmed
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  );
  fields.add("status");
  fields.add("public_token_expires_at");
  return Array.from(fields).join(", ");
}

/**
 * Centralized public invoice resolver with token format check, SHA-256 hash lookup,
 * draft exclusion, and expiration enforcement.
 * Returns ZERO invoice data when status is "not_found" or "expired".
 */
export async function resolvePublicInvoiceByToken(rawToken, { select = "*" } = {}) {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured", error: null, invoice: null, admin: null };
  }

  if (!isValidPublicToken(rawToken)) {
    return { status: "not_found", error: null, invoice: null, admin: null };
  }

  const tokenHash = hashPublicToken(rawToken);
  const admin = getSupabaseAdminClient();

  const { data: invoice, error } = await admin
    .from("invoices")
    .select(ensureAccessColumns(select))
    .eq("public_token_hash", tokenHash)
    .maybeSingle();

  if (error) {
    return { status: "error", error, invoice: null, admin: null };
  }

  const access = validatePublicInvoiceAccess(invoice);
  if (!access.ok) {
    return { status: access.reason, error: null, invoice: null, admin: null };
  }

  return { status: "ok", error: null, invoice, admin };
}

/**
 * Loads an invoice by its raw public token, hashing before database lookup.
 * Strips all internal IDs, hashes, ciphertexts, and raw gateway payloads.
 */
export async function loadPublicInvoiceByToken(
  rawToken,
  { markViewed = false, ipAddress = null } = {},
) {
  const resolved = await resolvePublicInvoiceByToken(rawToken);
  if (resolved.status !== "ok") {
    return { status: resolved.status, error: resolved.error || null, data: null };
  }

  const { invoice, admin } = resolved;

  let viewedAt = invoice.viewed_at;
  if (markViewed && !viewedAt && ["sent", "unpaid", "pending", "partially_paid", "overdue"].includes(invoice.status)) {
    const nowIso = new Date().toISOString();
    const { data: updated } = await admin
      .from("invoices")
      .update({ viewed_at: nowIso })
      .eq("id", invoice.id)
      .is("viewed_at", null)
      .select("viewed_at")
      .maybeSingle();

    if (updated) {
      viewedAt = updated.viewed_at;
      await admin.from("invoice_events").insert({
        invoice_id: invoice.id,
        event_type: "viewed",
        actor_type: "customer",
        actor_ip: ipAddress,
        notes: "Invoice dibuka oleh pelanggan melalui tautan publik.",
      });
    }
  }

  const [itemsRes, clientRes, quoteRes, paymentsRes, settingsRes] = await Promise.all([
    admin
      .from("invoice_items")
      .select("sort_order, item_name, description, quantity, unit, unit_price_idr, line_total_idr")
      .eq("invoice_id", invoice.id)
      .order("sort_order", { ascending: true }),
    admin
      .from("clients")
      .select("name, company_name, email, phone, address")
      .eq("id", invoice.client_id)
      .maybeSingle(),
    invoice.quotation_id
      ? admin
          .from("quotations")
          .select("quotation_number")
          .eq("id", invoice.quotation_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    admin
      .from("payment_transactions")
      .select("order_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, settlement_time, expiry_time, created_at")
      .eq("invoice_id", invoice.id)
      .order("created_at", { ascending: false }),
    admin
      .from("business_settings")
      .select("company_name, company_tagline, company_email, company_whatsapp, company_address, tax_id, payment_instructions")
      .eq("id", "default")
      .maybeSingle(),
  ]);

  const sanitizedInvoice = {
    invoice_number: invoice.invoice_number,
    invoice_date: invoice.invoice_date,
    invoice_type: invoice.invoice_type,
    milestone_label: invoice.milestone_label,
    payment_scheme: invoice.payment_scheme,
    dp_percentage: invoice.dp_percentage,
    payment_terms: invoice.payment_terms,
    project_name: invoice.project_name,
    description: invoice.description,
    currency: invoice.currency,
    subtotal_idr: invoice.subtotal_idr,
    discount_idr: invoice.discount_idr,
    tax_enabled: invoice.tax_enabled,
    tax_rate: invoice.tax_rate,
    tax_idr: invoice.tax_idr,
    total_idr: invoice.total_idr,
    paid_idr: invoice.paid_idr,
    remaining_idr: invoice.remaining_idr,
    status: invoice.status,
    issued_at: invoice.issued_at,
    due_date: invoice.due_date,
    paid_at: invoice.paid_at,
    viewed_at: viewedAt,
    notes: invoice.notes,
    terms_and_conditions: invoice.terms_and_conditions,
    created_at: invoice.created_at,
  };

  return {
    status: "ok",
    error: null,
    data: {
      invoice: sanitizedInvoice,
      items: itemsRes.data || [],
      client: clientRes.data || null,
      quotationNumber: quoteRes.data?.quotation_number || null,
      payments: paymentsRes.data || [],
      businessSettings: settingsRes.data || null,
    },
  };
}

/**
 * Loads minimal payment status summary for a public invoice token.
 * Enforces the same centralized token validation & expiration rules.
 */
export async function loadPublicInvoiceStatusByToken(rawToken) {
  const resolved = await resolvePublicInvoiceByToken(rawToken, {
    select: "id, invoice_number, status, total_idr, paid_idr, remaining_idr, paid_at, public_token_expires_at",
  });
  if (resolved.status !== "ok") {
    return { status: resolved.status, error: resolved.error || null, data: null };
  }

  const { invoice, admin } = resolved;
  const { data: latestTx } = await admin
    .from("payment_transactions")
    .select("order_id, payment_type, transaction_status, gross_amount_idr, refunded_amount_idr, settlement_time, created_at")
    .eq("invoice_id", invoice.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return {
    status: "ok",
    error: null,
    data: {
      invoiceNumber: invoice.invoice_number,
      status: invoice.status,
      totalIdr: invoice.total_idr,
      paidIdr: invoice.paid_idr,
      remainingIdr: invoice.remaining_idr,
      paidAt: invoice.paid_at,
      latestTransaction: latestTx || null,
    },
  };
}
