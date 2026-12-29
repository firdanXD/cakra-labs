import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatIdr } from "@/lib/billing/format";
import { createStoredTokenPair } from "@/lib/billing/tokens";
import { uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

function buildWhatsappUrl(phone, text) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const invoiceId = uuidSchema.parse(id);
    const body = await request.json().catch(() => ({}));
    const regenerate = Boolean(body?.regenerateToken);

    const { data: invoice, error } = await supabase
      .from("invoices")
      .select("*")
      .eq("id", invoiceId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!invoice) {
      return jsonError("Invoice tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }

    const canSend =
      invoice.status === "draft" ||
      (regenerate && ["sent", "unpaid", "pending", "partially_paid", "overdue"].includes(invoice.status));

    if (!canSend) {
      return jsonError("Invoice pada status saat ini tidak dapat dikirim ulang.", {
        status: 409,
        code: "INVALID_STATUS",
      });
    }

    const [itemsRes, clientRes] = await Promise.all([
      supabase.from("invoice_items").select("id").eq("invoice_id", invoiceId),
      supabase.from("clients").select("id, name, email, phone").eq("id", invoice.client_id).maybeSingle(),
    ]);

    if ((itemsRes.data || []).length === 0) {
      return jsonError("Invoice harus memiliki minimal 1 item.", { status: 400, code: "EMPTY_ITEMS" });
    }
    if (!clientRes.data?.name || (!clientRes.data.email && !clientRes.data.phone)) {
      return jsonError("Data pelanggan belum lengkap (nama dan email/WhatsApp).", {
        status: 400,
        code: "INCOMPLETE_CLIENT",
      });
    }

    const { rawToken, tokenHash, tokenEncrypted } = createStoredTokenPair();
    const nowIso = new Date().toISOString();
    const tokenExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const nextStatus = invoice.status === "draft" ? "sent" : invoice.status;

    const { data: updated, error: updateError } = await supabase
      .from("invoices")
      .update({
        public_token: null,
        public_token_hash: tokenHash,
        public_token_encrypted: tokenEncrypted,
        public_token_expires_at: tokenExpiresAt,
        issued_at: invoice.issued_at || nowIso,
        sent_at: nowIso,
        status: nextStatus,
      })
      .eq("id", invoiceId)
      .select("id, invoice_number, project_name, total_idr, paid_idr, remaining_idr, status, issued_at, sent_at, due_date")
      .single();

    if (updateError) return handleRouteError(updateError);

    const shareUrl = `${getSiteUrl()}/invoice/${rawToken}`;
    const waText = `Halo ${clientRes.data.name}, berikut tautan invoice resmi ${invoice.invoice_number} dari Cakra Labs untuk proyek "${invoice.project_name}" senilai ${formatIdr(updated.remaining_idr)}:\n\n${shareUrl}\n\nPembayaran dapat dilakukan langsung melalui metode pembayaran Midtrans yang tersedia pada halaman invoice.`;
    const whatsappUrl = buildWhatsappUrl(clientRes.data.phone, waText);
    const ip = getClientIp(request);

    await Promise.all([
      supabase.from("invoice_events").insert({
        invoice_id: invoiceId,
        event_type: regenerate ? "link_regenerated" : "sent",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: regenerate
          ? "Tautan publik invoice dibuat ulang."
          : "Invoice diterbitkan dan tautan pembayaran aman dibuat.",
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: regenerate ? "invoice.link_regenerated" : "invoice.sent",
        entityType: "invoice",
        entityId: invoiceId,
        metadata: { invoiceNumber: invoice.invoice_number, totalIdr: invoice.total_idr },
        ipAddress: ip,
      }),
    ]);

    return jsonOk({
      invoice: updated,
      shareUrl,
      whatsappUrl,
      emailSent: false,
      emailNotice:
        "Provider email belum terhubung. Bagikan tautan invoice melalui WhatsApp atau salin tautan.",
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
