import { requireAdmin } from "@/lib/auth/require-admin";
import { handleRouteError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

export async function GET(request) {
  try {
    const { supabase } = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearch(searchParams.get("q"));
    const status = searchParams.get("status") || "all";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";

    let txQuery = supabase
      .from("payment_transactions")
      .select(
        "id, invoice_id, provider, order_id, midtrans_transaction_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status, status_code, settlement_time, expiry_time, created_at, invoices(invoice_number, project_name)",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (q) {
      txQuery = txQuery.or(`order_id.ilike.%${q}%,payment_type.ilike.%${q}%,midtrans_transaction_id.ilike.%${q}%`);
    }
    if (status !== "all") {
      txQuery = txQuery.eq("transaction_status", status);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      txQuery = txQuery.gte("created_at", `${dateFrom}T00:00:00+07:00`);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      txQuery = txQuery.lte("created_at", `${dateTo}T23:59:59+07:00`);
    }

    const [txRes, webhookRes] = await Promise.all([
      txQuery,
      supabase
        .from("webhook_events")
        .select("id, order_id, transaction_status, status_code, gross_amount, signature_valid, processed, processing_result, error_message, received_at, processed_at")
        .order("received_at", { ascending: false })
        .limit(50),
    ]);

    if (txRes.error) return handleRouteError(txRes.error);
    if (webhookRes.error) return handleRouteError(webhookRes.error);

    return jsonOk({
      transactions: txRes.data || [],
      total: txRes.count ?? (txRes.data?.length || 0),
      webhookEvents: webhookRes.data || [],
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
