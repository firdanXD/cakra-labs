import "server-only";

import { getMidtransServerConfig } from "@/lib/env";

const DEFAULT_TIMEOUT_MS = 15_000;

function getEndpoints(isProduction) {
  return {
    snapApi: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    snapScript: isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js",
    coreApiBase: isProduction
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com",
  };
}

function buildAuthHeader(serverKey) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

export function getMidtransSnapScriptUrl() {
  const { isProduction } = getMidtransServerConfig();
  return getEndpoints(isProduction).snapScript;
}

export async function createSnapTransaction(payload) {
  const { serverKey, isProduction } = getMidtransServerConfig();
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY is not configured.");
  }

  const { snapApi } = getEndpoints(isProduction);
  const response = await fetch(snapApi, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: buildAuthHeader(serverKey),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.error_messages?.[0] ||
        `Midtrans Snap error (HTTP ${response.status}).`,
    );
    err.status = response.status;
    err.code = "MIDTRANS_SNAP_ERROR";
    err.details = data?.error_messages;
    throw err;
  }

  return data;
}

export async function getTransactionStatus(orderId) {
  const { serverKey, isProduction } = getMidtransServerConfig();
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY is not configured.");
  }

  const { coreApiBase } = getEndpoints(isProduction);
  const url = `${coreApiBase}/v2/${encodeURIComponent(orderId)}/status`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: buildAuthHeader(serverKey),
    },
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.status_message ||
        `Midtrans Status API error (HTTP ${response.status}).`,
    );
    err.status = response.status;
    err.code = "MIDTRANS_STATUS_ERROR";
    throw err;
  }

  return data;
}
