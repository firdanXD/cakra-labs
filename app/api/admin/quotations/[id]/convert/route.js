import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  calculatePercentageAmount,
  calculateRemainingInvoiceAllowance,
} from "@/lib/billing/calculations";
import { validateQuotationInvoicing } from "@/lib/billing/invoice-logic";
import {
  quotationConvertToInvoiceSchema,
  uuidSchema,
} from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const quotationId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = quotationConvertToInvoiceSchema.parse(body);

    const [qRes, qItemsRes, existingInvRes, settingsRes] = await Promise.all([
      supabase.from("quotations").select("*").eq("id", quotationId).maybeSingle(),
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("invoices")
        .select("id, invoice_type, total_idr, status")
        .eq("quotation_id", quotationId),
      supabase
        .from("business_settings")
        .select("default_invoice_terms")
        .eq("id", "default")
        .maybeSingle(),
    ]);

    if (qRes.error) return handleRouteError(qRes.error);
    const quotation = qRes.data;
    if (!quotation) {
      return jsonError("Quotation tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const existingInvoices = existingInvRes.data || [];
    const activeInvoices = existingInvoices.filter(
      (inv) => !["cancelled", "expired"].includes(inv.status),
    );
    const invoicedSoFar = activeInvoices.reduce(
      (sum, inv) => sum + Math.round(Number(inv.total_idr || 0)),
      0,
    );
    const remainingAllowance = calculateRemainingInvoiceAllowance(
      quotation.total_idr,
      invoicedSoFar,
    );

    let invoiceItems = [];
    let subtotalIdr = 0;
    let discountIdr = 0;
    let taxEnabled = false;
    let taxRate = 0;
    let taxIdr = 0;
    let totalIdr = 0;
    let label = parsed.milestoneLabel || null;
    let dpPct = null;

    if (parsed.invoiceType === "full") {
      invoiceItems = (qItemsRes.data || []).map((it, idx) => ({
        sort_order: idx,
        item_name: it.item_name,
        description: it.description,
        quantity: Number(it.quantity),
        unit: it.unit || "paket",
        unit_price_idr: Number(it.unit_price_idr),
        line_total_idr: Number(it.line_total_idr),
      }));
      subtotalIdr = Number(quotation.subtotal_idr);
      discountIdr = Number(quotation.discount_idr || 0);
      taxEnabled = Boolean(quotation.tax_enabled);
      taxRate = Number(quotation.tax_rate || 0);
      taxIdr = Number(quotation.tax_idr || 0);
      totalIdr = Number(quotation.total_idr);
      label = label || "Pembayaran Penuh (100%)";
    } else if (parsed.invoiceType === "dp") {
      dpPct = Math.round(Number(parsed.percentage ?? quotation.dp_percentage ?? 30));
      totalIdr =
        parsed.customAmountIdr !== undefined && parsed.customAmountIdr !== null
          ? Math.round(Number(parsed.customAmountIdr))
          : calculatePercentageAmount(quotation.total_idr, dpPct);
      subtotalIdr = totalIdr;
      label = label || `Down Payment (DP ${dpPct}%)`;
      invoiceItems = [
        {
          sort_order: 0,
          item_name: `${label} - ${quotation.project_name}`.slice(0, 200),
          description: `Tagihan uang muka berdasarkan quotation ${quotation.quotation_number}`,
          quantity: 1,
          unit: "termin",
          unit_price_idr: totalIdr,
          line_total_idr: totalIdr,
        },
      ];
    } else if (parsed.invoiceType === "final") {
      totalIdr =
        parsed.customAmountIdr !== undefined && parsed.customAmountIdr !== null
          ? Math.round(Number(parsed.customAmountIdr))
          : remainingAllowance;
      subtotalIdr = totalIdr;
      label = label || "Pelunasan";
      invoiceItems = [
        {
          sort_order: 0,
          item_name: `${label} - ${quotation.project_name}`.slice(0, 200),
          description: `Tagihan pelunasan sisa nilai proyek berdasarkan quotation ${quotation.quotation_number}`,
          quantity: 1,
          unit: "termin",
          unit_price_idr: totalIdr,
          line_total_idr: totalIdr,
        },
      ];
    } else {
      // milestone
      totalIdr =
        parsed.customAmountIdr !== undefined && parsed.customAmountIdr !== null
          ? Math.round(Number(parsed.customAmountIdr))
          : calculatePercentageAmount(quotation.total_idr, Number(parsed.percentage));
      subtotalIdr = totalIdr;
      label =
        label ||
        (parsed.percentage ? `Termin (${parsed.percentage}%)` : "Termin Pembayaran");
      invoiceItems = [
        {
          sort_order: 0,
          item_name: `${label} - ${quotation.project_name}`.slice(0, 200),
          description: `Tagihan termin berdasarkan quotation ${quotation.quotation_number}`,
          quantity: 1,
          unit: "termin",
          unit_price_idr: totalIdr,
          line_total_idr: totalIdr,
        },
      ];
    }

    const validation = validateQuotationInvoicing({
      quotation,
      existingInvoices,
      invoiceType: parsed.invoiceType,
      proposedTotalIdr: totalIdr,
    });

    if (!validation.ok) {
      return jsonError(validation.message, { status: 409, code: validation.code });
    }

    const { data: invoiceNumber, error: seqError } = await supabase.rpc(
      "next_document_number",
      { p_doc_type: "invoice" },
    );
    if (seqError || !invoiceNumber) {
      return handleRouteError(seqError || new Error("Failed to generate invoice number."));
    }

    const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: invoice, error: insertError } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
        quotation_id: quotation.id,
        client_id: quotation.client_id,
        invoice_type: parsed.invoiceType,
        milestone_label: label,
        invoice_date: parsed.invoiceDate || new Date().toISOString().slice(0, 10),
        payment_scheme: quotation.payment_scheme || "full",
        dp_percentage: dpPct ?? quotation.dp_percentage ?? null,
        payment_terms: quotation.payment_terms || [],
        project_name: quotation.project_name,
        description: quotation.scope_description,
        currency: "IDR",
        subtotal_idr: subtotalIdr,
        discount_idr: discountIdr,
        tax_enabled: taxEnabled,
        tax_rate: taxRate,
        tax_idr: taxIdr,
        total_idr: totalIdr,
        paid_idr: 0,
        status: "draft",
        due_date: parsed.dueDate || defaultDue,
        notes: parsed.notes || null,
        terms_and_conditions:
          parsed.termsAndConditions ||
          settingsRes.data?.default_invoice_terms ||
          null,
        created_by: user.id,
      })
      .select("*")
      .single();

    if (insertError) return handleRouteError(insertError);

    const { error: itemsError } = await supabase.from("invoice_items").insert(
      invoiceItems.map((it) => ({ ...it, invoice_id: invoice.id })),
    );
    if (itemsError) {
      await supabase.from("invoices").delete().eq("id", invoice.id);
      return handleRouteError(itemsError);
    }

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("invoice_events").insert({
        invoice_id: invoice.id,
        event_type: "created",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Draft invoice ${invoice.invoice_number} (${label}) dibuat dari quotation ${quotation.quotation_number}.`,
      }),
      quotation.status === "approved"
        ? supabase
            .from("quotations")
            .update({ status: "converted" })
            .eq("id", quotation.id)
            .eq("status", "approved")
        : Promise.resolve(),
      supabase.from("quotation_events").insert({
        quotation_id: quotation.id,
        event_type: "invoice_created",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Invoice ${invoice.invoice_number} (${label}) diterbitkan sebagai draft.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "quotation.converted_to_invoice",
        entityType: "invoice",
        entityId: invoice.id,
        metadata: {
          invoiceNumber: invoice.invoice_number,
          quotationNumber: quotation.quotation_number,
          invoiceType: parsed.invoiceType,
          totalIdr,
        },
        ipAddress: ip,
      }),
    ]);

    return jsonCreated({ invoice });
  } catch (error) {
    return handleRouteError(error);
  }
}
