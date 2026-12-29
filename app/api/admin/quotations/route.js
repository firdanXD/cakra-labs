import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  buildPaymentSchedule,
  calculateDocumentTotals,
} from "@/lib/billing/calculations";
import { calculateQuotationPaymentProgress } from "@/lib/billing/invoice-logic";
import {
  quotationCreateSchema,
  quotationStatuses,
} from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

export async function GET(request) {
  try {
    const { supabase } = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearch(searchParams.get("q"));
    const status = searchParams.get("status") || "all";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "50", 10) || 50),
    );
    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1,
    );
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let matchingClientIds = [];
    if (q) {
      const { data: clients } = await supabase
        .from("clients")
        .select("id")
        .or(`name.ilike.%${q}%,company_name.ilike.%${q}%`)
        .limit(100);
      matchingClientIds = (clients || []).map((c) => c.id);
    }

    let query = supabase
      .from("quotations")
      .select(
        "id, quotation_number, client_id, inquiry_id, project_name, service_type, quotation_date, valid_until, total_idr, status, payment_scheme, dp_percentage, created_at, updated_at, clients(name, company_name)",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (q) {
      if (matchingClientIds.length > 0) {
        query = query.or(
          `quotation_number.ilike.%${q}%,project_name.ilike.%${q}%,client_id.in.(${matchingClientIds.join(",")})`,
        );
      } else {
        query = query.or(
          `quotation_number.ilike.%${q}%,project_name.ilike.%${q}%`,
        );
      }
    }

    if (status !== "all" && quotationStatuses.includes(status)) {
      query = query.eq("status", status);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      query = query.gte("quotation_date", dateFrom);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      query = query.lte("quotation_date", dateTo);
    }

    const { data, error, count } = await query;
    if (error) return handleRouteError(error);

    const rows = data || [];
    const quotationIds = rows.map((row) => row.id);
    const invoicesByQuotation = new Map();
    const txByInvoice = new Map();

    if (quotationIds.length > 0) {
      const { data: invData } = await supabase
        .from("invoices")
        .select("id, quotation_id, total_idr, paid_idr, status")
        .in("quotation_id", quotationIds);
      const linkedInvoices = invData || [];
      for (const inv of linkedInvoices) {
        const list = invoicesByQuotation.get(inv.quotation_id) || [];
        list.push(inv);
        invoicesByQuotation.set(inv.quotation_id, list);
      }

      if (linkedInvoices.length > 0) {
        const { data: txData } = await supabase
          .from("payment_transactions")
          .select(
            "invoice_id, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status",
          )
          .in(
            "invoice_id",
            linkedInvoices.map((inv) => inv.id),
          );
        for (const tx of txData || []) {
          const list = txByInvoice.get(tx.invoice_id) || [];
          list.push(tx);
          txByInvoice.set(tx.invoice_id, list);
        }
      }
    }

    const quotations = rows.map((row) => {
      const qInvoices = invoicesByQuotation.get(row.id) || [];
      const qTransactions = qInvoices.flatMap(
        (inv) => txByInvoice.get(inv.id) || [],
      );
      return {
        ...row,
        payment_progress: calculateQuotationPaymentProgress({
          quotation: row,
          invoices: qInvoices,
          transactions: qTransactions,
        }),
      };
    });

    return jsonOk({
      quotations,
      total: count ?? rows.length,
      page,
      limit,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request) {
  try {
    const { supabase, user } = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = quotationCreateSchema.parse(body);

    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id, name")
      .eq("id", parsed.clientId)
      .maybeSingle();

    if (clientError) return handleRouteError(clientError);
    if (!client) {
      return jsonError("Pelanggan tidak ditemukan.", {
        status: 400,
        code: "CLIENT_NOT_FOUND",
      });
    }

    // Recompute all monetary totals and payment terms strictly on the server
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

    const { data: quotationNumber, error: seqError } = await supabase.rpc(
      "next_document_number",
      { p_doc_type: "quotation" },
    );

    if (seqError || !quotationNumber) {
      return handleRouteError(
        seqError || new Error("Failed to generate quotation number."),
      );
    }

    let resolvedServiceType = parsed.serviceType || null;
    if (parsed.serviceCategoryId) {
      const { data: cat } = await supabase
        .from("service_categories")
        .select("id, name")
        .eq("id", parsed.serviceCategoryId)
        .maybeSingle();
      if (cat) resolvedServiceType = cat.name;
    }

    const { data: quotation, error: insertError } = await supabase
      .from("quotations")
      .insert({
        quotation_number: quotationNumber,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
        client_id: parsed.clientId,
        inquiry_id: parsed.inquiryId || null,
        service_category_id: parsed.serviceCategoryId || null,
        service_type: resolvedServiceType,
        quotation_date:
          parsed.quotationDate || new Date().toISOString().slice(0, 10),
        project_name: parsed.projectName,
        scope_description: parsed.scopeDescription,
        currency: "IDR",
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
        status: "draft",
        created_by: user.id,
      })
      .select("*")
      .single();

    if (insertError) return handleRouteError(insertError);

    const itemRows = totals.items.map((item, idx) => ({
      quotation_id: quotation.id,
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

    if (itemsError) {
      await supabase.from("quotations").delete().eq("id", quotation.id);
      return handleRouteError(itemsError);
    }

    const ip = getClientIp(request);

    await Promise.all([
      supabase.from("quotation_events").insert({
        quotation_id: quotation.id,
        event_type: "created",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Quotation draft ${quotation.quotation_number} dibuat.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "quotation.created",
        entityType: "quotation",
        entityId: quotation.id,
        metadata: {
          quotationNumber: quotation.quotation_number,
          clientId: client.id,
          totalIdr: quotation.total_idr,
          paymentScheme: quotation.payment_scheme,
        },
        ipAddress: ip,
      }),
      parsed.inquiryId
        ? supabase
            .from("project_inquiries")
            .update({ status: "quotation_draft", client_id: client.id })
            .eq("id", parsed.inquiryId)
            .in("status", ["new", "reviewing"])
        : Promise.resolve(),
    ]);

    return jsonCreated({ quotation });
  } catch (error) {
    return handleRouteError(error);
  }
}
