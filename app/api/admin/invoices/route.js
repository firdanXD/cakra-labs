import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { calculateDocumentTotals } from "@/lib/billing/calculations";
import { validateQuotationInvoicing } from "@/lib/billing/invoice-logic";
import {
  invoiceCreateSchema,
  invoiceStatuses,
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
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("limit") || "50", 10) || 50));
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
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
      .from("invoices")
      .select(
        "id, invoice_number, quotation_id, client_id, invoice_type, milestone_label, project_name, invoice_date, due_date, total_idr, paid_idr, remaining_idr, status, created_at, clients(name, company_name), quotations(quotation_number)",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (q) {
      if (matchingClientIds.length > 0) {
        query = query.or(
          `invoice_number.ilike.%${q}%,project_name.ilike.%${q}%,client_id.in.(${matchingClientIds.join(",")})`,
        );
      } else {
        query = query.or(`invoice_number.ilike.%${q}%,project_name.ilike.%${q}%`);
      }
    }

    if (status !== "all" && invoiceStatuses.includes(status)) {
      query = query.eq("status", status);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      query = query.gte("invoice_date", dateFrom);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      query = query.lte("invoice_date", dateTo);
    }

    const { data, error, count } = await query;
    if (error) return handleRouteError(error);

    return jsonOk({
      invoices: data || [],
      total: count ?? (data?.length || 0),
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
    const parsed = invoiceCreateSchema.parse(body);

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

    if (parsed.quotationId) {
      const [qRes, existingInvRes] = await Promise.all([
        supabase
          .from("quotations")
          .select("id, quotation_number, status, total_idr")
          .eq("id", parsed.quotationId)
          .maybeSingle(),
        supabase
          .from("invoices")
          .select("id, invoice_type, total_idr, status")
          .eq("quotation_id", parsed.quotationId),
      ]);
      if (qRes.error) return handleRouteError(qRes.error);

      const check = validateQuotationInvoicing({
        quotation: qRes.data,
        existingInvoices: existingInvRes.data || [],
        invoiceType: parsed.invoiceType,
        proposedTotalIdr: totals.totalIdr,
      });

      if (!check.ok) {
        return jsonError(check.message, { status: 409, code: check.code });
      }
    }

    const { data: invoiceNumber, error: seqError } = await supabase.rpc(
      "next_document_number",
      { p_doc_type: "invoice" },
    );
    if (seqError || !invoiceNumber) {
      return handleRouteError(seqError || new Error("Failed to generate invoice number."));
    }

    const { data: invoice, error: insertError } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
        quotation_id: parsed.quotationId || null,
        client_id: parsed.clientId,
        invoice_type: parsed.invoiceType,
        milestone_label: parsed.milestoneLabel,
        invoice_date: parsed.invoiceDate || new Date().toISOString().slice(0, 10),
        payment_scheme: parsed.paymentScheme,
        dp_percentage: parsed.dpPercentage ?? null,
        payment_terms: parsed.paymentTerms || [],
        project_name: parsed.projectName,
        description: parsed.description,
        currency: "IDR",
        subtotal_idr: totals.subtotalIdr,
        discount_idr: totals.discountIdr,
        tax_enabled: totals.taxEnabled,
        tax_rate: totals.taxRate,
        tax_idr: totals.taxIdr,
        total_idr: totals.totalIdr,
        paid_idr: 0,
        status: "draft",
        due_date: parsed.dueDate,
        notes: parsed.notes,
        terms_and_conditions: parsed.termsAndConditions,
        created_by: user.id,
      })
      .select("*")
      .single();

    if (insertError) return handleRouteError(insertError);

    const itemRows = totals.items.map((item, idx) => ({
      invoice_id: invoice.id,
      sort_order: idx,
      item_name: item.itemName,
      description: item.description || null,
      quantity: item.quantity,
      unit: item.unit || "paket",
      unit_price_idr: item.unitPriceIdr,
      line_total_idr: item.lineTotalIdr,
    }));

    const { error: itemsError } = await supabase.from("invoice_items").insert(itemRows);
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
        notes: `Draft invoice ${invoice.invoice_number} dibuat.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "invoice.created",
        entityType: "invoice",
        entityId: invoice.id,
        metadata: {
          invoiceNumber: invoice.invoice_number,
          invoiceType: invoice.invoice_type,
          totalIdr: invoice.total_idr,
          quotationId: invoice.quotation_id,
        },
        ipAddress: ip,
      }),
    ]);

    return jsonCreated({ invoice });
  } catch (error) {
    return handleRouteError(error);
  }
}
