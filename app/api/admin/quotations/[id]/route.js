import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  buildPaymentSchedule,
  calculateDocumentTotals,
} from "@/lib/billing/calculations";
import { calculateQuotationPaymentProgress } from "@/lib/billing/invoice-logic";
import { revealStoredToken } from "@/lib/billing/tokens";
import { quotationUpdateSchema, uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const quotationId = uuidSchema.parse(id);

    const { data: quotation, error } = await supabase
      .from("quotations")
      .select("*")
      .eq("id", quotationId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!quotation) {
      return jsonError("Quotation tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const [itemsRes, clientRes, eventsRes, logsRes, invoicesRes] = await Promise.all([
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("clients")
        .select("id, name, company_name, email, phone, address")
        .eq("id", quotation.client_id)
        .maybeSingle(),
      supabase
        .from("quotation_events")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("id, actor_email, action, metadata, created_at")
        .eq("entity_type", "quotation")
        .eq("entity_id", quotationId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("invoices")
        .select(
          "id, invoice_number, invoice_type, milestone_label, total_idr, paid_idr, remaining_idr, status, due_date, paid_at, created_at",
        )
        .eq("quotation_id", quotationId)
        .order("created_at", { ascending: true }),
    ]);

    const invoices = invoicesRes.data || [];
    let transactions = [];
    if (invoices.length > 0) {
      const { data: txData } = await supabase
        .from("payment_transactions")
        .select(
          "invoice_id, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status",
        )
        .in(
          "invoice_id",
          invoices.map((inv) => inv.id),
        );
      transactions = txData || [];
    }

    const paymentProgress = calculateQuotationPaymentProgress({
      quotation,
      invoices,
      transactions,
    });

    const revealedToken = revealStoredToken(quotation.public_token_encrypted);
    const shareUrl = revealedToken
      ? `${getSiteUrl()}/quotation/${revealedToken}`
      : null;

    const {
      public_token_hash: _hash,
      public_token_encrypted: _enc,
      ...safeQuotation
    } = quotation;
    void _hash;
    void _enc;

    return jsonOk({
      quotation: safeQuotation,
      items: itemsRes.data || [],
      client: clientRes.data || null,
      events: eventsRes.data || [],
      auditLogs: logsRes.data || [],
      invoices,
      paymentProgress,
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
    const quotationId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = quotationUpdateSchema.parse(body);

    const { data: current, error: currentError } = await supabase
      .from("quotations")
      .select("id, quotation_number, status")
      .eq("id", quotationId)
      .maybeSingle();

    if (currentError) return handleRouteError(currentError);
    if (!current) {
      return jsonError("Quotation tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    if (current.status !== "draft") {
      return jsonError(
        "Hanya quotation berstatus Draft yang dapat diubah. Duplikasi quotation untuk membuat revisi baru.",
        { status: 409, code: "QUOTATION_NOT_EDITABLE" },
      );
    }

    const totals = calculateDocumentTotals({
      items: parsed.items,
      discountIdr: parsed.discountIdr,
      taxEnabled: parsed.taxEnabled,
      taxRate: parsed.taxRate,
    });

    const schedule = buildPaymentSchedule({
      totalIdr: totals.totalIdr,
      paymentScheme: parsed.paymentScheme,
      dpPercentage: parsed.dpPercentage,
      paymentTerms: parsed.paymentTerms,
    });

    let resolvedServiceType = parsed.serviceType || null;
    if (parsed.serviceCategoryId) {
      const { data: cat } = await supabase
        .from("service_categories")
        .select("id, name")
        .eq("id", parsed.serviceCategoryId)
        .maybeSingle();
      if (cat) resolvedServiceType = cat.name;
    }

    const { data: updated, error: updateError } = await supabase
      .from("quotations")
      .update({
        client_id: parsed.clientId,
        service_category_id: parsed.serviceCategoryId || null,
        service_type: resolvedServiceType,
        quotation_date:
          parsed.quotationDate || new Date().toISOString().slice(0, 10),
        project_name: parsed.projectName,
        scope_description: parsed.scopeDescription,
        subtotal_idr: totals.subtotalIdr,
        discount_idr: totals.discountIdr,
        tax_enabled: totals.taxEnabled,
        tax_rate: totals.taxRate,
        tax_idr: totals.taxIdr,
        total_idr: totals.totalIdr,
        estimated_duration: parsed.estimatedDuration,
        terms_and_conditions: parsed.termsAndConditions,
        customer_notes: parsed.customerNotes,
        internal_notes: parsed.internalNotes,
        valid_until: parsed.validUntil,
        payment_scheme: schedule.paymentScheme,
        dp_percentage: schedule.dpPercentage,
        payment_terms: schedule.paymentTerms,
      })
      .eq("id", quotationId)
      .eq("status", "draft")
      .select("*")
      .single();

    if (updateError) return handleRouteError(updateError);

    await supabase
      .from("quotation_items")
      .delete()
      .eq("quotation_id", quotationId);

    const itemRows = totals.items.map((item, idx) => ({
      quotation_id: quotationId,
      sort_order: idx,
      item_name: item.itemName,
      description: item.description || null,
      quantity: item.quantity,
      unit: item.unit || "paket",
      unit_price_idr: item.unitPriceIdr,
      line_total_idr: item.lineTotalIdr,
    }));

    const { error: itemsError } = await supabase
      .from("quotation_items")
      .insert(itemRows);

    if (itemsError) return handleRouteError(itemsError);

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("quotation_events").insert({
        quotation_id: quotationId,
        event_type: "updated",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Draft quotation ${current.quotation_number} diperbarui.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "quotation.updated",
        entityType: "quotation",
        entityId: quotationId,
        metadata: {
          quotationNumber: current.quotation_number,
          totalIdr: updated.total_idr,
        },
        ipAddress: ip,
      }),
    ]);

    return jsonOk({ quotation: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
