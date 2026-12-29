import { loadPublicQuotationByToken } from "@/lib/billing/quotation-service";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `quotation-read:${ip}`,
    limit: 30,
    windowMs: 60 * 1000,
  });

  if (!limit.allowed) {
    return jsonError("Terlalu banyak permintaan. Silakan coba sebentar lagi.", {
      status: 429,
      code: "RATE_LIMITED",
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  try {
    const { token } = await context.params;
    const result = await loadPublicQuotationByToken(token, {
      markViewed: true,
      ipAddress: ip,
    });

    if (result.status === "unconfigured") {
      return jsonError("Sistem belum terhubung ke database.", {
        status: 503,
        code: "SUPABASE_NOT_CONFIGURED",
      });
    }

    if (result.status === "not_found") {
      return jsonError("Quotation tidak ditemukan atau tautan tidak valid.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    return jsonOk(result.data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
