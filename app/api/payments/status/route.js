import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({ key: `payment-status:${ip}`, limit: 30, windowMs: 60_000 });
  if (!limit.allowed) {
    return jsonError("Terlalu banyak permintaan.", {
      status: 429,
      code: "RATE_LIMITED",
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  const { searchParams } = new URL(request.url);
  const orderId = String(searchParams.get("order_id") || "").trim();
  if (!orderId || !/^[A-Za-z0-9_-]{4,64}$/.test(orderId)) {
    return jsonError("Order ID tidak valid.", { status: 400, code: "INVALID_ORDER_ID" });
  }

  if (!isSupabaseConfigured()) {
    return jsonError("Database belum terkonfigurasi.", { status: 503, code: "SUPABASE_NOT_CONFIGURED" });
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: tx, error } = await admin
      .from("payment_transactions")
      .select(
        "order_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, settlement_time, expiry_time, created_at, invoices(invoice_number, project_name, status, total_idr, paid_idr, remaining_idr)",
      )
      .eq("order_id", orderId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!tx) {
      return jsonError("Transaksi tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }

    return jsonOk(
      {
        orderId: tx.order_id,
        transactionStatus: tx.transaction_status,
        paymentType: tx.payment_type,
        grossAmountIdr: tx.gross_amount_idr,
        settlementTime: tx.settlement_time,
        expiryTime: tx.expiry_time,
        createdAt: tx.created_at,
        invoice: tx.invoices || null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
