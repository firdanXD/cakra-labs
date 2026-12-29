import { midtransWebhookSchema } from "@/lib/billing/validators";
import { getMidtransServerConfig, isSupabaseConfigured } from "@/lib/env";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { prepareMidtransRpcParams } from "@/lib/midtrans/signature";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { serverKey } = getMidtransServerConfig();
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

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = midtransWebhookSchema.parse(rawBody);
    const prepared = prepareMidtransRpcParams({
      payload: parsed,
      serverKey,
      requireSignature: true,
      source: "webhook",
    });

    const admin = getSupabaseAdminClient();

    if (!prepared.ok) {
      if (prepared.code === "INVALID_SIGNATURE") {
        // Log invalid signature attempt without modifying any payment/invoice state
        await admin.from("webhook_events").insert({
          provider: "midtrans",
          idempotency_key: `invalid:${parsed.order_id}:${Date.now()}`,
          order_id: parsed.order_id,
          transaction_id: parsed.transaction_id || null,
          transaction_status: parsed.transaction_status,
          status_code: parsed.status_code,
          gross_amount: parsed.gross_amount,
          signature_valid: false,
          processed: true,
          processing_result: "INVALID_SIGNATURE",
          error_message: "Signature SHA-512 tidak valid.",
          payload: {
            source: "webhook",
            order_id: parsed.order_id,
            status_code: parsed.status_code,
            gross_amount: parsed.gross_amount,
            transaction_status: parsed.transaction_status,
          },
          processed_at: new Date().toISOString(),
        });
      }

      return jsonError(prepared.message, {
        status: prepared.status,
        code: prepared.code,
      });
    }

    const { data, error } = await admin.rpc(
      "process_midtrans_webhook",
      prepared.rpcParams,
    );

    if (error) return handleRouteError(error);

    if (!data?.ok) {
      const code = data?.code || "WEBHOOK_ERROR";
      const status = code === "ORDER_NOT_FOUND" ? 404 : 400;
      return jsonError(data?.message || "Webhook tidak dapat diproses.", {
        status,
        code,
      });
    }

    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error);
  }
}
