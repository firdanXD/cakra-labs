import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { invoiceCancelSchema, uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const invoiceId = uuidSchema.parse(id);
    const body = await request.json().catch(() => ({}));
    const parsed = invoiceCancelSchema.parse(body);

    const { data: current, error } = await supabase
      .from("invoices")
      .select("id, invoice_number, status, paid_idr")
      .eq("id", invoiceId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!current) {
      return jsonError("Invoice tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }

    if (Number(current.paid_idr || 0) > 0 || ["paid", "partially_paid", "cancelled"].includes(current.status)) {
      return jsonError(
        "Invoice yang sudah memiliki pembayaran terverifikasi atau sudah dibatalkan tidak dapat dibatalkan.",
        { status: 409, code: "CANNOT_CANCEL_INVOICE" },
      );
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateError } = await supabase
      .from("invoices")
      .update({
        status: "cancelled",
        cancelled_at: nowIso,
        cancelled_reason: parsed.reason || null,
        public_token: null,
        public_token_hash: null,
        public_token_encrypted: null,
      })
      .eq("id", invoiceId)
      .select("id, invoice_number, status, cancelled_at, cancelled_reason")
      .single();

    if (updateError) return handleRouteError(updateError);

    const ip = getClientIp(request);
    await Promise.all([
      supabase.from("invoice_events").insert({
        invoice_id: invoiceId,
        event_type: "cancelled",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: parsed.reason || "Invoice dibatalkan oleh admin.",
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "invoice.cancelled",
        entityType: "invoice",
        entityId: invoiceId,
        metadata: { invoiceNumber: current.invoice_number, reason: parsed.reason || null },
        ipAddress: ip,
      }),
    ]);

    return jsonOk({ invoice: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
