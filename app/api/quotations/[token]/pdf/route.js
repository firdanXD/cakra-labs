import { generateQuotationPdf } from "@/lib/billing/quotation-pdf";
import { loadPublicQuotationByToken } from "@/lib/billing/quotation-service";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `quotation-pdf:${ip}`,
    limit: 20,
    windowMs: 60 * 1000,
  });

  if (!limit.allowed) {
    return jsonError("Terlalu banyak permintaan PDF. Silakan coba lagi.", {
      status: 429,
      code: "RATE_LIMITED",
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  try {
    const { token } = await context.params;
    const result = await loadPublicQuotationByToken(token, {
      markViewed: false,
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

    const pdfBytes = await generateQuotationPdf({
      quotation: result.data.quotation,
      items: result.data.items,
      client: result.data.client || {},
      businessSettings: result.data.businessSettings || null,
    });

    const filename =
      `${result.data.quotation.quotation_number || "quotation"}.pdf`.replace(
        /[^A-Za-z0-9._-]/g,
        "_",
      );

    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
