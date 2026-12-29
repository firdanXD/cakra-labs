import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk(data, init = {}) {
  const { status = 200, headers } = init;
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function jsonCreated(data, init = {}) {
  return jsonOk(data, { ...init, status: 201 });
}

export function jsonError(
  message,
  { status = 400, code = "BAD_REQUEST", details, headers } = {},
) {
  const error = { code, message };
  if (details !== undefined) error.details = details;
  return NextResponse.json({ ok: false, error }, { status, headers });
}

export function handleRouteError(error) {
  if (error instanceof ZodError) {
    return jsonError("Data yang dikirim tidak valid.", {
      status: 400,
      code: "VALIDATION_ERROR",
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (error?.name === "AuthError" && typeof error.status === "number") {
    return jsonError(error.message, {
      status: error.status,
      code: error.code || "AUTH_ERROR",
    });
  }

  if (
    error?.name === "BillingCalculationError" ||
    error?.name === "ValidationError"
  ) {
    return jsonError(error.message, {
      status: 400,
      code: error.code || "INVALID_INPUT",
    });
  }

  console.error("[API Error]", {
    name: error?.name,
    message: error?.message,
    code: error?.code,
  });

  return jsonError("Terjadi kesalahan pada server. Silakan coba lagi.", {
    status: 500,
    code: "INTERNAL_ERROR",
  });
}
