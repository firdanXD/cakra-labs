import { hashPublicToken, isValidPublicToken } from "@/lib/billing/tokens";
import { quotationRespondSchema } from "@/lib/billing/validators";
import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `quotation-respond:${ip}`,
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    return jsonError("Terlalu banyak percobaan. Silakan coba lagi nanti.", {
      status: 429,
      code: "RATE_LIMITED",
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  try {
    const { token } = await context.params;
    if (!isValidPublicToken(token)) {
      return jsonError("Quotation tidak ditemukan atau tautan tidak valid.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const body = await request.json().catch(() => null);
    const parsed = quotationRespondSchema.parse(body);

    if (!isSupabaseConfigured()) {
      return jsonError("Sistem belum terhubung ke database.", {
        status: 503,
        code: "SUPABASE_NOT_CONFIGURED",
      });
    }

    const tokenHash = hashPublicToken(token);
    const admin = getSupabaseAdminClient();

    const { data, error } = await admin.rpc("respond_to_quotation", {
      p_token_hash: tokenHash,
      p_decision: parsed.decision,
      p_actor_name:
        parsed.decision === "approve" ? parsed.approvedByName.trim() : null,
      p_rejected_reason:
        parsed.decision === "reject" ? parsed.rejectedReason.trim() : null,
      p_actor_ip: ip,
    });

    if (error) return handleRouteError(error);

    if (!data?.ok) {
      const code = data?.code || "CONFLICT";
      const status =
        code === "NOT_FOUND"
          ? 404
          : code === "EXPIRED"
            ? 410
            : code === "INVALID_DECISION"
              ? 400
              : 409;
      return jsonError(
        data?.message || "Quotation tidak dapat direspons.",
        { status, code },
      );
    }

    return jsonOk({
      status: data.status,
      quotationNumber: data.quotation_number,
      approvedAt: data.approved_at || null,
      approvedByName: data.approved_by_name || null,
      rejectedAt: data.rejected_at || null,
      rejectedReason: data.rejected_reason || null,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
