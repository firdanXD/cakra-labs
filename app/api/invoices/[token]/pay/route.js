import {
  buildMidtransOrderId,
  buildMidtransSnapPayload,
  isInvoicePayable,
} from "@/lib/billing/invoice-logic";
import { resolvePublicInvoiceByToken } from "@/lib/billing/invoice-service";
import { getSiteUrl, isMidtransConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import {
  createSnapTransaction,
  getMidtransSnapScriptUrl,
} from "@/lib/midtrans/client";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const ip = getClientIp(request);
  const { token } = await context.params;

  const limit = checkRateLimit({
    key: `invoice-pay:${ip}:${String(token || "").slice(0, 12)}`,
    limit: 6,
    windowMs: 5 * 60 * 1000,
  });
  if (!limit.allowed) {
    return jsonError(
      "Terlalu banyak percobaan membuat pembayaran. Tunggu beberapa menit lalu coba lagi.",
      {
        status: 429,
        code: "RATE_LIMITED",
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  try {
    const resolved = await resolvePublicInvoiceByToken(token);
    if (resolved.status === "unconfigured") {
      return jsonError("Database belum terkonfigurasi.", {
        status: 503,
        code: "SUPABASE_NOT_CONFIGURED",
      });
    }
    if (resolved.status === "error") {
      return handleRouteError(resolved.error);
    }
    if (resolved.status === "expired") {
      return jsonError(
        "Tautan invoice sudah kedaluwarsa. Hubungi Cakra Labs untuk meminta tautan baru.",
        {
          status: 410,
          code: "TOKEN_EXPIRED",
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    if (resolved.status === "not_found" || !resolved.invoice) {
      return jsonError("Invoice tidak ditemukan atau tautan tidak valid.", {
        status: 404,
        code: "NOT_FOUND",
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (!isMidtransConfigured()) {
      return jsonError(
        "Gateway pembayaran Midtrans Sandbox belum dikonfigurasi. Lengkapi MIDTRANS_SERVER_KEY dan NEXT_PUBLIC_MIDTRANS_CLIENT_KEY.",
        { status: 503, code: "MIDTRANS_NOT_CONFIGURED" },
      );
    }

    const { invoice, admin } = resolved;

    const payableCheck = isInvoicePayable(invoice);
    if (!payableCheck.payable) {
      return jsonError(payableCheck.message, {
        status: 409,
        code: payableCheck.code,
      });
    }

    // Authoritative amount ALWAYS comes from database remaining_idr
    const amountIdr = payableCheck.remainingIdr;

    // Duplicate-click protection: reuse an active Snap session with the same amount
    const cutoffIso = new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString();
    const { data: existingTx } = await admin
      .from("payment_transactions")
      .select("order_id, snap_token, snap_redirect_url, gross_amount_idr, transaction_status, created_at")
      .eq("invoice_id", invoice.id)
      .in("transaction_status", ["created", "pending"])
      .eq("gross_amount_idr", amountIdr)
      .not("snap_token", "is", null)
      .gte("created_at", cutoffIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingTx?.snap_token) {
      return jsonOk({
        orderId: existingTx.order_id,
        snapToken: existingTx.snap_token,
        redirectUrl: existingTx.snap_redirect_url,
        amountIdr: Number(existingTx.gross_amount_idr),
        snapScriptUrl: getMidtransSnapScriptUrl(),
        reused: true,
      });
    }

    const { data: client } = await admin
      .from("clients")
      .select("name, email, phone")
      .eq("id", invoice.client_id)
      .maybeSingle();

    const orderId = buildMidtransOrderId(invoice.invoice_number, `${Math.floor(Date.now() / 1000)}`);
    const snapPayload = buildMidtransSnapPayload({
      invoice,
      client: client || {},
      orderId,
      amountIdr,
      siteUrl: getSiteUrl(),
    });

    const snapResponse = await createSnapTransaction(snapPayload);

    const { error: insertError } = await admin.from("payment_transactions").insert({
      invoice_id: invoice.id,
      provider: "midtrans",
      order_id: orderId,
      snap_token: snapResponse.token || null,
      snap_redirect_url: snapResponse.redirect_url || null,
      gross_amount_idr: amountIdr,
      transaction_status: "created",
      payment_term_label: invoice.milestone_label || null,
      raw_snap_response: snapResponse,
    });

    if (insertError) return handleRouteError(insertError);

    await admin.from("invoice_events").insert({
      invoice_id: invoice.id,
      event_type: "payment_initiated",
      actor_type: "customer",
      actor_ip: ip,
      notes: `Sesi pembayaran Midtrans Snap dibuat (${orderId}).`,
      metadata: { orderId, amountIdr },
    });

    return jsonOk({
      orderId,
      snapToken: snapResponse.token,
      redirectUrl: snapResponse.redirect_url,
      amountIdr,
      snapScriptUrl: getMidtransSnapScriptUrl(),
      reused: false,
    });
  } catch (error) {
    if (error?.code === "MIDTRANS_SNAP_ERROR") {
      return jsonError(error.message, {
        status: 502,
        code: "MIDTRANS_SNAP_ERROR",
      });
    }
    return handleRouteError(error);
  }
}
