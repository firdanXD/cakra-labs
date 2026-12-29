import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { calculateDocumentTotals } from "@/lib/billing/calculations";
import { formatIdr } from "@/lib/billing/format";
import { createStoredTokenPair } from "@/lib/billing/tokens";
import { uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

function buildClientWhatsappUrl(phone, text) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const quotationId = uuidSchema.parse(id);
    const body = await request.json().catch(() => ({}));
    const regenerate = Boolean(body?.regenerateToken);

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

    const canSend =
      quotation.status === "draft" ||
      (regenerate && ["sent", "viewed"].includes(quotation.status));

    if (!canSend) {
      return jsonError(
        "Quotation pada status saat ini tidak dapat dikirim ulang.",
        { status: 409, code: "INVALID_STATUS" },
      );
    }

    const [itemsRes, clientRes] = await Promise.all([
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("clients")
        .select("id, name, company_name, email, phone")
        .eq("id", quotation.client_id)
        .maybeSingle(),
    ]);

    const items = itemsRes.data || [];
    const client = clientRes.data;

    if (!client?.name || (!client.email && !client.phone)) {
      return jsonError(
        "Data pelanggan belum lengkap (minimal nama dan email atau nomor WhatsApp).",
        { status: 400, code: "INCOMPLETE_CLIENT" },
      );
    }

    if (items.length === 0) {
      return jsonError("Quotation harus memiliki minimal 1 item pekerjaan.", {
        status: 400,
        code: "EMPTY_ITEMS",
      });
    }

    const recomputed = calculateDocumentTotals({
      items: items.map((item) => ({
        quantity: Number(item.quantity),
        unitPriceIdr: Number(item.unit_price_idr),
      })),
      discountIdr: Number(quotation.discount_idr || 0),
      taxEnabled: Boolean(quotation.tax_enabled),
      taxRate: Number(quotation.tax_rate || 0),
    });

    if (recomputed.totalIdr !== Number(quotation.total_idr)) {
      return jsonError(
        "Total quotation tidak konsisten dengan rincian item. Simpan ulang draft terlebih dahulu.",
        { status: 409, code: "TOTAL_MISMATCH" },
      );
    }

    const { rawToken, tokenHash, tokenEncrypted } = createStoredTokenPair();
    const now = new Date();
    const tokenExpiresAt = quotation.valid_until
      ? new Date(quotation.valid_until).toISOString()
      : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: updated, error: updateError } = await supabase
      .from("quotations")
      .update({
        public_token: null,
        public_token_hash: tokenHash,
        public_token_encrypted: tokenEncrypted,
        public_token_expires_at: tokenExpiresAt,
        status: "sent",
        sent_at: now.toISOString(),
      })
      .eq("id", quotationId)
      .select(
        "id, quotation_number, project_name, total_idr, status, sent_at, valid_until, public_token_expires_at",
      )
      .single();

    if (updateError) return handleRouteError(updateError);

    const shareUrl = `${getSiteUrl()}/quotation/${rawToken}`;
    const waMessage = `Halo ${client.name}, berikut tautan penawaran resmi (Quotation) ${quotation.quotation_number} dari Cakra Labs untuk proyek "${quotation.project_name}" senilai ${formatIdr(quotation.total_idr)}:\n\n${shareUrl}\n\nSilakan tinjau rincian pekerjaan dan lakukan persetujuan langsung pada halaman tersebut.`;
    const whatsappUrl = buildClientWhatsappUrl(client.phone, waMessage);
    const ip = getClientIp(request);

    await Promise.all([
      supabase.from("quotation_events").insert({
        quotation_id: quotationId,
        event_type: regenerate ? "link_regenerated" : "sent",
        actor_type: "admin",
        actor_name: user.email,
        actor_ip: ip,
        notes: regenerate
          ? "Tautan publik quotation dibuat ulang (tautan lama tidak berlaku)."
          : "Quotation dikirim dan tautan publik aman dibuat.",
      }),
      writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: regenerate ? "quotation.link_regenerated" : "quotation.sent",
        entityType: "quotation",
        entityId: quotationId,
        metadata: {
          quotationNumber: quotation.quotation_number,
          totalIdr: quotation.total_idr,
        },
        ipAddress: ip,
      }),
      quotation.inquiry_id
        ? supabase
            .from("project_inquiries")
            .update({ status: "quotation_sent" })
            .eq("id", quotation.inquiry_id)
            .in("status", ["new", "reviewing", "quotation_draft"])
        : Promise.resolve(),
    ]);

    return jsonOk({
      quotation: updated,
      shareUrl,
      whatsappUrl,
      emailSent: false,
      emailNotice:
        "Provider email belum terhubung. Bagikan tautan quotation melalui WhatsApp atau salin tautan di atas.",
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
