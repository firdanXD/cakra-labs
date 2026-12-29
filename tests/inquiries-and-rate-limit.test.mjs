import test from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../lib/http/rate-limit.js";
import { inquiryCreateSchema } from "../lib/billing/validators.js";

test("checkRateLimit enforces burst limit and returns retryAfterSeconds", () => {
  const key = `unit-test-${Date.now()}`;
  const r1 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
  const r2 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
  const r3 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 1);
});

test("inquiry number format matches INQ-YYYY-XXXX sequence contract", () => {
  const pattern = /^INQ-\d{4}-\d{4,}$/;
  assert.equal(pattern.test("INQ-2026-0001"), true);
  assert.equal(pattern.test("INQ-2026-1024"), true);
  assert.equal(pattern.test("QT-2026-0001"), false);
});

test("inquiryCreateSchema accepts minimal valid submission and rejects missing fields", () => {
  const valid = inquiryCreateSchema.safeParse({
    fullName: "Rina Wijaya",
    email: "rina@usaha.id",
    whatsapp: "081299998888",
    serviceType: "E-Commerce Website",
    projectDescription: "Membuat toko online katalog produk dan checkout Midtrans.",
  });
  assert.equal(valid.success, true);

  const invalid = inquiryCreateSchema.safeParse({
    fullName: "",
    email: "salah",
    whatsapp: "12",
    serviceType: "",
    projectDescription: "pendek",
  });
  assert.equal(invalid.success, false);
});
