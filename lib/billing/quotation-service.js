import "server-only";

import { isQuotationExpired } from "@/lib/billing/calculations";
import { calculateQuotationPaymentProgress } from "@/lib/billing/invoice-logic";
import { hashPublicToken, isValidPublicToken } from "@/lib/billing/tokens";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Loads a quotation by its raw public token, hashing before database lookup.
 * Strips all internal IDs, internal notes, and token secrets before returning.
 */
export async function loadPublicQuotationByToken(
  rawToken,
  { markViewed = false, ipAddress = null } = {},
) {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured", data: null };
  }

  if (!isValidPublicToken(rawToken)) {
    return { status: "not_found", data: null };
  }

  const tokenHash = hashPublicToken(rawToken);
  const admin = getSupabaseAdminClient();

  const { data: quotation, error } = await admin
    .from("quotations")
    .select("*")
    .eq("public_token_hash", tokenHash)
    .maybeSingle();

  if (error || !quotation || quotation.status === "draft") {
    return { status: "not_found", data: null };
  }

  let currentStatus = quotation.status;
  let viewedAt = quotation.viewed_at;

  if (["sent", "viewed"].includes(currentStatus) && isQuotationExpired(quotation)) {
    currentStatus = "expired";
    await admin
      .from("quotations")
      .update({ status: "expired" })
      .eq("id", quotation.id)
      .in("status", ["sent", "viewed"]);

    await admin.from("quotation_events").insert({
      quotation_id: quotation.id,
      event_type: "expired",
      actor_type: "system",
      actor_ip: ipAddress,
      notes: "Quotation otomatis ditandai kedaluwarsa saat diakses.",
    });
  } else if (markViewed && currentStatus === "sent") {
    const nowIso = new Date().toISOString();
    const { data: updated } = await admin
      .from("quotations")
      .update({ status: "viewed", viewed_at: nowIso })
      .eq("id", quotation.id)
      .eq("status", "sent")
      .select("status, viewed_at")
      .maybeSingle();

    if (updated) {
      currentStatus = updated.status;
      viewedAt = updated.viewed_at;
      await admin.from("quotation_events").insert({
        quotation_id: quotation.id,
        event_type: "viewed",
        actor_type: "customer",
        actor_ip: ipAddress,
        notes: "Quotation dibuka oleh pelanggan melalui tautan publik.",
      });
    }
  }

  const [itemsRes, clientRes, settingsRes, invoicesRes] = await Promise.all([
    admin
      .from("quotation_items")
      .select("sort_order, item_name, description, quantity, unit, unit_price_idr, line_total_idr")
      .eq("quotation_id", quotation.id)
      .order("sort_order", { ascending: true }),
    admin
      .from("clients")
      .select("name, company_name, email, phone, address")
      .eq("id", quotation.client_id)
      .maybeSingle(),
    admin
      .from("business_settings")
      .select("company_name, company_tagline, company_email, company_whatsapp, company_address, tax_id")
      .eq("id", "default")
      .maybeSingle(),
    currentStatus === "converted"
      ? admin
          .from("invoices")
          .select("id, total_idr, paid_idr, status")
          .eq("quotation_id", quotation.id)
      : Promise.resolve({ data: [] }),
  ]);

  let paymentProgress = null;
  if (currentStatus === "converted") {
    const linkedInvoices = invoicesRes.data || [];
    let linkedTx = [];
    if (linkedInvoices.length > 0) {
      const { data: txData } = await admin
        .from("payment_transactions")
        .select(
          "invoice_id, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status",
        )
        .in(
          "invoice_id",
          linkedInvoices.map((inv) => inv.id),
        );
      linkedTx = txData || [];
    }
    const computed = calculateQuotationPaymentProgress({
      quotation,
      invoices: linkedInvoices,
      transactions: linkedTx,
    });
    // Expose only safe aggregate payment figures (zero internal IDs/tokens)
    paymentProgress = {
      quotationTotalIdr: computed.quotationTotalIdr,
      activeInvoiceCount: computed.activeInvoiceCount,
      activeInvoicedIdr: computed.activeInvoicedIdr,
      paidIdr: computed.paidIdr,
      uninvoicedIdr: computed.uninvoicedIdr,
      unpaidIdr: computed.unpaidIdr,
      paymentPercentage: computed.paymentPercentage,
      paymentStatus: computed.paymentStatus,
      isFullyPaid: computed.isFullyPaid,
    };
  }

  const sanitizedQuotation = {
    quotation_number: quotation.quotation_number,
    quotation_date: quotation.quotation_date,
    project_name: quotation.project_name,
    service_type: quotation.service_type,
    scope_description: quotation.scope_description,
    currency: quotation.currency,
    subtotal_idr: quotation.subtotal_idr,
    discount_idr: quotation.discount_idr,
    tax_enabled: quotation.tax_enabled,
    tax_rate: quotation.tax_rate,
    tax_idr: quotation.tax_idr,
    total_idr: quotation.total_idr,
    estimated_duration: quotation.estimated_duration,
    terms_and_conditions: quotation.terms_and_conditions,
    customer_notes: quotation.customer_notes,
    valid_until: quotation.valid_until,
    payment_scheme: quotation.payment_scheme,
    dp_percentage: quotation.dp_percentage,
    payment_terms: quotation.payment_terms,
    status: currentStatus,
    sent_at: quotation.sent_at,
    viewed_at: viewedAt,
    approved_at: quotation.approved_at,
    approved_by_name: quotation.approved_by_name,
    rejected_at: quotation.rejected_at,
    rejected_reason: quotation.rejected_reason,
    cancelled_at: quotation.cancelled_at,
    created_at: quotation.created_at,
  };

  return {
    status: "ok",
    data: {
      quotation: sanitizedQuotation,
      items: itemsRes.data || [],
      client: clientRes.data || null,
      businessSettings: settingsRes.data || null,
      paymentProgress,
    },
  };
}
