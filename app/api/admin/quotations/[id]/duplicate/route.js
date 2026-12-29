import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const sourceId = uuidSchema.parse(id);

    const [qRes, itemsRes] = await Promise.all([
      supabase.from("quotations").select("*").eq("id", sourceId).maybeSingle(),
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", sourceId)
        .order("sort_order", { ascending: true }),
    ]);

    if (qRes.error) return handleRouteError(qRes.error);
    if (!qRes.data) {
      return jsonError("Quotation sumber tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const source = qRes.data;
    const sourceItems = itemsRes.data || [];

    const { data: quotationNumber, error: seqError } = await supabase.rpc(
      "next_document_number",
      { p_doc_type: "quotation" },
    );
    if (seqError || !quotationNumber) {
      return handleRouteError(
        seqError || new Error("Failed to generate quotation number."),
      );
    }

    const { data: cloned, error: insertError } = await supabase
      .from("quotations")
      .insert({
        quotation_number: quotationNumber,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
        client_id: source.client_id,
        inquiry_id: source.inquiry_id,
        service_category_id: source.service_category_id,
        service_type: source.service_type,
        quotation_date: new Date().toISOString().slice(0, 10),
        project_name: source.project_name,
        scope_description: source.scope_description,
        currency: source.currency,
        subtotal_idr: source.subtotal_idr,
        discount_idr: source.discount_idr,
        tax_enabled: source.tax_enabled,
        tax_rate: source.tax_rate,
        tax_idr: source.tax_idr,
        total_idr: source.total_idr,
        estimated_duration: source.estimated_duration,
        terms_and_conditions: source.terms_and_conditions,
        customer_notes: source.customer_notes,
        internal_notes: source.internal_notes,
        valid_until: source.valid_until,
        payment_scheme: source.payment_scheme,
        dp_percentage: source.dp_percentage,
        payment_terms: source.payment_terms,
        status: "draft",
        duplicated_from_id: source.id,
        created_by: user.id,
      })
      .select("*")
      .single();

    if (insertError) return handleRouteError(insertError);

    if (sourceItems.length > 0) {
      await supabase.from("quotation_items").insert(
        sourceItems.map((item, idx) => ({
          quotation_id: cloned.id,
          sort_order: idx,
          item_name: item.item_name,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unit_price_idr: item.unit_price_idr,
          line_total_idr: item.line_total_idr,
        })),
      );
    }

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("quotation_events").insert({
        quotation_id: cloned.id,
        event_type: "created",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: `Diduplikasi dari ${source.quotation_number}.`,
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "quotation.duplicated",
        entityType: "quotation",
        entityId: cloned.id,
        metadata: {
          quotationNumber: cloned.quotation_number,
          duplicatedFrom: source.quotation_number,
        },
        ipAddress: ip,
      }),
    ]);

    return jsonCreated({ quotation: cloned });
  } catch (error) {
    return handleRouteError(error);
  }
}
