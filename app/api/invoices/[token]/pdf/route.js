import { generateInvoicePdf } from "@/lib/billing/invoice-pdf";
import { loadPublicInvoiceByToken } from "@/lib/billing/invoice-service";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({ key: `invoice-pdf:${ip}`, limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return jsonError("Terlalu banyak permintaan PDF. Silakan coba lagi.", {
      status: 429,
      code: "RATE_LIMITED",
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  try {
    const { token } = await context.params;
    const result = await loadPublicInvoiceByToken(token, { markViewed: false, ipAddress: ip });
    if (result.status === "unconfigured") {
      return jsonError("Sistem belum terhubung ke database.", { status: 503, code: "SUPABASE_NOT_CONFIGURED" });
    }
    if (result.status === "error") {
      return handleRouteError(result.error);
    }
    if (result.status === "expired") {
      return jsonError(
        "Tautan invoice sudah kedaluwarsa. Hubungi Cakra Labs untuk meminta tautan baru.",
        {
          status: 410,
          code: "TOKEN_EXPIRED",
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    if (result.status === "not_found") {
      return jsonError("Invoice tidak ditemukan atau tautan tidak valid.", {
        status: 404,
        code: "NOT_FOUND",
        headers: { "Cache-Control": "no-store" },
      });
    }

    const pdfBytes = await generateInvoicePdf({
      invoice: result.data.invoice,
      items: result.data.items,
      client: result.data.client || {},
      quotationNumber: result.data.quotationNumber,
      payments: result.data.payments,
      businessSettings: result.data.businessSettings,
    });

    const filename = `${result.data.invoice.invoice_number || "invoice"}.pdf`.replace(/[^A-Za-z0-9._-]/g, "_");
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
