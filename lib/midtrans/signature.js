import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Computes Midtrans webhook SHA-512 signature:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
export function computeMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  serverKey,
}) {
  const payload = `${String(orderId)}${String(statusCode)}${String(grossAmount)}${String(serverKey)}`;
  return createHash("sha512").update(payload, "utf8").digest("hex");
}

/**
 * Constant-time verification of Midtrans webhook signature_key.
 */
export function verifyMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
  serverKey,
}) {
  if (
    !orderId ||
    !statusCode ||
    !grossAmount ||
    !signatureKey ||
    !serverKey
  ) {
    return false;
  }

  const expected = computeMidtransSignature({
    orderId,
    statusCode,
    grossAmount,
    serverKey,
  });

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(String(signatureKey).toLowerCase(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Safely compares a Midtrans gross_amount string (e.g. "3000000.00")
 * against an integer IDR amount in the database (e.g. 3000000).
 */
export function parseMidtransGrossAmountIdr(grossAmount) {
  if (typeof grossAmount !== "string" && typeof grossAmount !== "number") {
    return null;
  }
  const str = String(grossAmount).trim();
  if (!/^\d+(\.0{1,2})?$/.test(str)) {
    return null;
  }
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * Extracts cumulative refund amount (integer IDR) from a Midtrans webhook payload.
 * Prefers top-level `refund_amount`; falls back to summing `refunds[].refund_amount`.
 * Returns null if absent or invalid.
 */
export function extractMidtransRefundAmountIdr(payload) {
  if (!payload || typeof payload !== "object") return null;

  const hasTopLevel =
    payload.refund_amount !== undefined &&
    payload.refund_amount !== null &&
    String(payload.refund_amount).trim() !== "";

  if (hasTopLevel) {
    const parsed = parseMidtransGrossAmountIdr(payload.refund_amount);
    return parsed !== null && parsed > 0 ? parsed : null;
  }

  if (Array.isArray(payload.refunds) && payload.refunds.length > 0) {
    let sum = 0;
    for (const entry of payload.refunds) {
      const parsed = parseMidtransGrossAmountIdr(entry?.refund_amount);
      if (parsed === null || parsed <= 0) {
        return null;
      }
      sum += parsed;
      if (!Number.isSafeInteger(sum)) {
        return null;
      }
    }
    return sum > 0 ? sum : null;
  }

  return null;
}

/**
 * Builds a deterministic idempotency key for Midtrans webhooks.
 * For refund/partial_refund events, incorporates cumulative refund amount and
 * sorted unique refund identifiers so distinct partial refunds do not collide,
 * while duplicate deliveries collapse to the same key.
 */
export function buildMidtransWebhookIdempotencyKey(parsed, refundAmountIdr = null) {
  const base = `${parsed.order_id}:${parsed.transaction_status}:${parsed.status_code}:${parsed.fraud_status || "none"}`;
  if (
    parsed.transaction_status !== "partial_refund" &&
    parsed.transaction_status !== "refund"
  ) {
    return base;
  }

  const refIds = Array.isArray(parsed.refunds)
    ? Array.from(
        new Set(
          parsed.refunds
            .map((r) => {
              if (r?.refund_chargeback_id !== undefined && r?.refund_chargeback_id !== null) {
                return `cb:${String(r.refund_chargeback_id)}`;
              }
              if (r?.refund_key) {
                return `key:${String(r.refund_key).trim()}`;
              }
              return null;
            })
            .filter(Boolean),
        ),
      ).sort()
    : [];

  const amountPart = refundAmountIdr !== null && refundAmountIdr !== undefined
    ? String(refundAmountIdr)
    : "none";
  return refIds.length > 0
    ? `${base}:ref=${amountPart}:ids=${refIds.join(",")}`
    : `${base}:ref=${amountPart}`;
}

/**
 * Parses a Midtrans timestamp string (typically "YYYY-MM-DD HH:mm:ss" in WIB/+07:00)
 * into an ISO 8601 UTC string, returning null when absent or invalid.
 */
export function parseMidtransTimestamp(value) {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  const isoCandidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}+07:00`
    : trimmed;
  const date = new Date(isoCandidate);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Validates and prepares exact 14-parameter RPC payload for public.process_midtrans_webhook.
 * Shared by both inbound webhook handler and admin Midtrans Status API reconciliation so both
 * enforce identical signature, order_id, gross_amount, refund, and idempotency_key guarantees.
 */
export function prepareMidtransRpcParams({
  payload,
  serverKey,
  expectedOrderId = null,
  expectedAmountIdr = null,
  requireSignature = true,
  source = "webhook",
}) {
  if (!payload || typeof payload !== "object") {
    return {
      ok: false,
      code: "INVALID_PAYLOAD",
      status: 400,
      message: "Payload Midtrans tidak valid.",
    };
  }

  const orderId = String(payload.order_id || "").trim();
  const statusCode = String(payload.status_code || "").trim();
  const grossAmount = String(payload.gross_amount ?? "").trim();
  const transactionStatus = String(payload.transaction_status || "").trim();

  if (!orderId || !statusCode || !grossAmount || !transactionStatus) {
    return {
      ok: false,
      code: "INVALID_PAYLOAD",
      status: 400,
      message: "Field wajib respons Midtrans tidak lengkap.",
    };
  }

  if (expectedOrderId && orderId !== String(expectedOrderId).trim()) {
    return {
      ok: false,
      code: "ORDER_ID_MISMATCH",
      status: 409,
      message: "Order ID dari Midtrans tidak cocok dengan transaksi database.",
    };
  }

  const hasSignature =
    typeof payload.signature_key === "string" &&
    payload.signature_key.trim() !== "";
  let signatureVerified = false;

  if (requireSignature || hasSignature) {
    const valid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey: payload.signature_key,
      serverKey,
    });
    if (!valid) {
      return {
        ok: false,
        code: "INVALID_SIGNATURE",
        status: 403,
        message: "Signature Midtrans tidak valid.",
      };
    }
    signatureVerified = true;
  }

  const grossAmountIdr = parseMidtransGrossAmountIdr(grossAmount);
  if (grossAmountIdr === null) {
    return {
      ok: false,
      code: "INVALID_AMOUNT",
      status: 400,
      message: "Format gross_amount tidak valid.",
    };
  }

  if (
    expectedAmountIdr !== null &&
    expectedAmountIdr !== undefined &&
    grossAmountIdr !== Math.round(Number(expectedAmountIdr))
  ) {
    return {
      ok: false,
      code: "AMOUNT_MISMATCH",
      status: 409,
      message: "Nominal dari Midtrans tidak sesuai transaksi database.",
    };
  }

  const normalizedPayload = {
    ...payload,
    order_id: orderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    transaction_status: transactionStatus,
  };

  const isRefundEvent =
    transactionStatus === "partial_refund" || transactionStatus === "refund";
  const refundAmountIdr = isRefundEvent
    ? extractMidtransRefundAmountIdr(normalizedPayload)
    : null;
  const hasExplicitTopLevelRefundAmount =
    payload.refund_amount !== undefined &&
    payload.refund_amount !== null &&
    String(payload.refund_amount).trim() !== "";

  // Preserve explicit invalid refund_amount detection inside RPC (never silently treat as full refund)
  const rpcRefundAmountIdr =
    transactionStatus === "refund" &&
    hasExplicitTopLevelRefundAmount &&
    refundAmountIdr === null
      ? -1
      : refundAmountIdr;

  const idempotencyKey = buildMidtransWebhookIdempotencyKey(
    normalizedPayload,
    refundAmountIdr,
  );

  const sanitizedRefunds = Array.isArray(payload.refunds)
    ? payload.refunds.slice(0, 50).map((entry) => ({
        refund_chargeback_id: entry?.refund_chargeback_id ?? null,
        refund_amount: entry?.refund_amount ?? null,
        refund_key: entry?.refund_key ?? null,
        created_at: entry?.created_at ?? null,
        reason: typeof entry?.reason === "string" ? entry.reason.slice(0, 200) : null,
      }))
    : null;

  const sanitizedPayload = {
    source,
    order_id: orderId,
    transaction_id: payload.transaction_id || null,
    status_code: statusCode,
    transaction_status: transactionStatus,
    fraud_status: payload.fraud_status || null,
    payment_type: payload.payment_type || null,
    gross_amount: grossAmount,
    refund_amount: payload.refund_amount ?? null,
    ...(sanitizedRefunds ? { refunds: sanitizedRefunds } : {}),
    transaction_time: payload.transaction_time || null,
    settlement_time: payload.settlement_time || null,
    expiry_time: payload.expiry_time || null,
  };

  return {
    ok: true,
    idempotencyKey,
    grossAmountIdr,
    refundAmountIdr,
    signatureVerified,
    rpcParams: {
      p_idempotency_key: idempotencyKey,
      p_order_id: orderId,
      p_transaction_id: payload.transaction_id || null,
      p_transaction_status: transactionStatus,
      p_fraud_status: payload.fraud_status || null,
      p_status_code: statusCode,
      p_payment_type: payload.payment_type || null,
      p_gross_amount_text: grossAmount,
      p_gross_amount_idr: grossAmountIdr,
      p_transaction_time: parseMidtransTimestamp(payload.transaction_time),
      p_settlement_time: parseMidtransTimestamp(payload.settlement_time),
      p_expiry_time: parseMidtransTimestamp(payload.expiry_time),
      p_payload: sanitizedPayload,
      p_refund_amount_idr: rpcRefundAmountIdr,
    },
  };
}
