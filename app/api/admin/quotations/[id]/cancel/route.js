import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { quotationCancelSchema, uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const quotationId = uuidSchema.parse(id);
    const body = await request.json().catch(() => ({}));
    const parsed = quotationCancelSchema.parse(body);

    const { data: current, error } = await supabase
      .from("quotations")
      .select("id, quotation_number, status")
      .eq("id", quotationId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!current) {
      return jsonError("Quotation tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    if (!["draft", "sent", "viewed"].includes(current.status)) {
      return jsonError(
        "Quotation yang sudah disetujui, ditolak, kedaluwarsa, dikonversi, atau dibatalkan tidak dapat dibatalkan ulang.",
        { status: 409, code: "INVALID_STATUS" },
      );
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateError } = await supabase
      .from("quotations")
      .update({
        status: "cancelled",
        cancelled_at: nowIso,
        cancelled_reason: parsed.reason || null,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
      })
      .eq("id", quotationId)
      .select("id, quotation_number, status, cancelled_at, cancelled_reason")
      .single();

    if (updateError) return handleRouteError(updateError);

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("quotation_events").insert({
        quotation_id: quotationId,
        event_type: "cancelled",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: parsed.reason || "Quotation dibatalkan oleh admin.",
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "quotation.cancelled",
        entityType: "quotation",
        entityId: quotationId,
        metadata: {
          quotationNumber: current.quotation_number,
          reason: parsed.reason || null,
        },
        ipAddress: ip,
      }),
    ]);

    return jsonOk({ quotation: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
