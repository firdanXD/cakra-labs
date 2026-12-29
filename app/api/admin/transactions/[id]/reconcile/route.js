import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { uuidSchema } from "@/lib/billing/validators";
import { getMidtransServerConfig, isSupabaseConfigured } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { getTransactionStatus } from "@/lib/midtrans/client";
import { prepareMidtransRpcParams } from "@/lib/midtrans/signature";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const transactionId = uuidSchema.parse(id);

    const { serverKey, isProduction } = getMidtransServerConfig();
    if (!serverKey) {
      return jsonError("Midtrans Server Key belum dikonfigurasi.", {
        status: 503,
        code: "MIDTRANS_NOT_CONFIGURED",
      });
    }

    if (!isSupabaseConfigured()) {
      return jsonError("Database belum terkonfigurasi.", {
        status: 503,
        code: "SUPABASE_NOT_CONFIGURED",
      });
    }

    // Lookup authoritative transaction row from database (never trust client order_id/amount)
    const { data: tx, error: txError } = await supabase
      .from("payment_transactions")
      .select("id, invoice_id, order_id, gross_amount_idr, transaction_status")
      .eq("id", transactionId)
      .maybeSingle();

    if (txError) return handleRouteError(txError);
    if (!tx) {
      return jsonError("Transaksi tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const statusData = await getTransactionStatus(tx.order_id);

    // Midtrans returns HTTP 200 with status_code "404" if user never picked a method in Snap
    if (String(statusData?.status_code) === "404") {
      return jsonOk({
        code: "NOT_FOUND_IN_MIDTRANS",
        orderId: tx.order_id,
        transactionStatus: tx.transaction_status,
        message:
          "Transaksi belum terbentuk di Midtrans (pelanggan belum memilih metode pembayaran).",
      });
    }

    const prepared = prepareMidtransRpcParams({
      payload: statusData,
      serverKey,
      expectedOrderId: tx.order_id,
      expectedAmountIdr: tx.gross_amount_idr,
      requireSignature: false,
      source: "midtrans_status_api",
    });

    if (!prepared.ok) {
      return jsonError(prepared.message, {
        status: prepared.status,
        code: prepared.code,
      });
    }

    const admin = getSupabaseAdminClient();
    const { data: rpcData, error: rpcError } = await admin.rpc(
      "process_midtrans_webhook",
      prepared.rpcParams,
    );

    if (rpcError) return handleRouteError(rpcError);

    if (!rpcData?.ok) {
      const code = rpcData?.code || "RECONCILE_ERROR";
      const status = code === "ORDER_NOT_FOUND" ? 404 : 400;
      return jsonError(
        rpcData?.message || "Rekonsiliasi transaksi tidak dapat diproses.",
        { status, code },
      );
    }

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "transaction.reconciled_via_midtrans",
      entityType: "invoice",
      entityId: tx.invoice_id,
      metadata: {
        orderId: tx.order_id,
        rpcCode: rpcData.code,
        transactionStatus: rpcData.transaction_status,
        invoiceStatus: rpcData.invoice_status,
        paidIdr: rpcData.paid_idr,
        signatureVerified: prepared.signatureVerified,
        midtransMode: isProduction ? "production" : "sandbox",
      },
      ipAddress: getClientIp(request),
    });

    return jsonOk({
      ...rpcData,
      reconciledBy: user.email,
      signatureVerified: prepared.signatureVerified,
    });
  } catch (error) {
    if (error?.code === "MIDTRANS_STATUS_ERROR") {
      return jsonError(error.message, {
        status: 502,
        code: "MIDTRANS_STATUS_ERROR",
      });
    }
    return handleRouteError(error);
  }
}
