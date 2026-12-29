import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { calculateDocumentTotals } from "@/lib/billing/calculations";
import { validateQuotationInvoicing } from "@/lib/billing/invoice-logic";
import { revealStoredToken } from "@/lib/billing/tokens";
import { invoiceUpdateSchema, uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const invoiceId = uuidSchema.parse(id);

    const { data: invoice, error } = await supabase
      .from("invoices")
      .select("*")
      .eq("id", invoiceId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!invoice) {
      return jsonError("Invoice tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }

    const [itemsRes, clientRes, quoteRes, paymentsRes, eventsRes, logsRes] =
      await Promise.all([
        supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId).order("sort_order", { ascending: true }),
        supabase.from("clients").select("id, name, company_name, email, phone, address").eq("id", invoice.client_id).maybeSingle(),
        invoice.quotation_id
          ? supabase.from("quotations").select("id, quotation_number, total_idr, status").eq("id", invoice.quotation_id).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from("payment_transactions").select("id, order_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status, status_code, settlement_time, expiry_time, created_at").eq("invoice_id", invoiceId).order("created_at", { ascending: false }),
        supabase.from("invoice_events").select("*").eq("invoice_id", invoiceId).order("created_at", { ascending: false }),
        supabase.from("audit_logs").select("id, actor_email, action, metadata, created_at").eq("entity_type", "invoice").eq("entity_id", invoiceId).order("created_at", { ascending: false }).limit(50),
      ]);

    const revealedToken = revealStoredToken(invoice.public_token_encrypted);
    const shareUrl = revealedToken ? `${getSiteUrl()}/invoice/${revealedToken}` : null;

    const { public_token_hash: _h, public_token_encrypted: _e, ...safeInvoice } = invoice;
    void _h;
    void _e;

    return jsonOk({
      invoice: safeInvoice,
      items: itemsRes.data || [],
      client: clientRes.data || null,
      quotation: quoteRes.data || null,
      payments: paymentsRes.data || [],
      events: eventsRes.data || [],
      auditLogs: logsRes.data || [],
      shareUrl,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const invoiceId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = invoiceUpdateSchema.parse(body);

    const { data: current, error: currentError } = await supabase
      .from("invoices")
      .select("id, invoice_number, quotation_id, status")
      .eq("id", invoiceId)
      .maybeSingle();

    if (currentError) return handleRouteError(currentError);
    if (!current) {
      return jsonError("Invoice tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }
    if (current.status !== "draft") {
      return jsonError("Hanya invoice berstatus Draft yang dapat diubah.", {
        status: 409,
        code: "INVOICE_NOT_EDITABLE",
      });
    }

    const totals = calculateDocumentTotals({
      items: parsed.items,
      discountIdr: parsed.discountIdr,
      taxEnabled: parsed.taxEnabled,
      taxRate: parsed.taxRate,
    });

    if (totals.totalIdr <= 0) {
      return jsonError("Total invoice harus lebih besar dari Rp0.", {
        status: 400,
        code: "INVALID_AMOUNT",
      });
    }

    if (current.quotation_id) {
      const [qRes, otherInvsRes] = await Promise.all([
        supabase.from("quotations").select("id, status, total_idr").eq("id", current.quotation_id).maybeSingle(),
        supabase.from("invoices").select("id, invoice_type, total_idr, status").eq("quotation_id", current.quotation_id).neq("id", invoiceId),
      ]);
      const check = validateQuotationInvoicing({
        quotation: qRes.data,
        existingInvoices: otherInvsRes.data || [],
        invoiceType: parsed.invoiceType,
        proposedTotalIdr: totals.totalIdr,
      });
      if (!check.ok) {
        return jsonError(check.message, { status: 409, code: check.code });
      }
    }

    const { data: updated, error: updateError } = await supabase
      .from("invoices")
      .update({
        client_id: parsed.clientId,
        invoice_type: parsed.invoiceType,
        milestone_label: parsed.milestoneLabel,
        invoice_date: parsed.invoiceDate || new Date().toISOString().slice(0, 10),
        project_name: parsed.projectName,
        description: parsed.description,
        subtotal_idr: totals.subtotalIdr,
        discount_idr: totals.discountIdr,
        tax_enabled: totals.taxEnabled,
        tax_rate: totals.taxRate,
        tax_idr: totals.taxIdr,
        total_idr: totals.totalIdr,
        due_date: parsed.dueDate,
        notes: parsed.notes,
        terms_and_conditions: parsed.termsAndConditions,
      })
      .eq("id", invoiceId)
      .eq("status", "draft")
      .select("*")
      .single();

    if (updateError) return handleRouteError(updateError);

    await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
    const { error: itemsError } = await supabase.from("invoice_items").insert(
      totals.items.map((item, idx) => ({
        invoice_id: invoiceId,
        sort_order: idx,
        item_name: item.itemName,
        description: item.description || null,
        quantity: item.quantity,
        unit: item.unit || "paket",
        unit_price_idr: item.unitPriceIdr,
        line_total_idr: item.lineTotalIdr,
      })),
    );
    if (itemsError) return handleRouteError(itemsError);

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("invoice_events").insert({
        invoice_id: invoiceId,
        event_type: "updated",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Draft invoice ${current.invoice_number} diperbarui.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "invoice.updated",
        entityType: "invoice",
        entityId: invoiceId,
        metadata: { invoiceNumber: current.invoice_number, totalIdr: updated.total_idr },
        ipAddress: ip,
      }),
    ]);

    return jsonOk({ invoice: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
