import test from "node:test";
import assert from "node:assert/strict";
import {
  BillingCalculationError,
  buildPaymentSchedule,
  calculateDocumentTotals,
  evaluateQuotationResponse,
  isQuotationExpired,
} from "../lib/billing/calculations.js";
import {
  decryptPublicToken,
  encryptPublicToken,
  generateRawPublicToken,
  hashPublicToken,
  isValidPublicToken,
} from "../lib/billing/token-crypto.js";
import {
  quotationCancelSchema,
  quotationCreateSchema,
} from "../lib/billing/validators.js";

test("buildPaymentSchedule supports full, dp, and milestone schemes", () => {
  const full = buildPaymentSchedule({
    totalIdr: 10_000_000,
    paymentScheme: "full",
  });
  assert.equal(full.paymentScheme, "full");
  assert.equal(full.paymentTerms.length, 1);
  assert.equal(full.paymentTerms[0].amountIdr, 10_000_000);

  const dp = buildPaymentSchedule({
    totalIdr: 10_000_000,
    paymentScheme: "dp",
    dpPercentage: 30,
  });
  assert.equal(dp.paymentTerms.length, 2);
  assert.equal(dp.paymentTerms[0].amountIdr, 3_000_000);
  assert.equal(dp.paymentTerms[1].amountIdr, 7_000_000);

  const milestone = buildPaymentSchedule({
    totalIdr: 10_000_000,
    paymentScheme: "milestone",
    paymentTerms: [
      { label: "DP", percentage: 30, dueDescription: "Kickoff" },
      { label: "Termin 2", percentage: 40, dueDescription: "Staging" },
      { label: "Pelunasan", percentage: 30, dueDescription: "Go-live" },
    ],
  });
  const totalScheduled = milestone.paymentTerms.reduce(
    (s, t) => s + t.amountIdr,
    0,
  );
  assert.equal(totalScheduled, 10_000_000);
});

test("buildPaymentSchedule blocks milestone over 100% or exceeding total", () => {
  assert.throws(
    () =>
      buildPaymentSchedule({
        totalIdr: 10_000_000,
        paymentScheme: "milestone",
        paymentTerms: [
          { label: "DP", percentage: 60 },
          { label: "Final", percentage: 50 },
        ],
      }),
    BillingCalculationError,
  );

  assert.throws(
    () =>
      buildPaymentSchedule({
        totalIdr: 5_000_000,
        paymentScheme: "milestone",
        paymentTerms: [{ label: "Over", percentage: 100, amountIdr: 6_000_000 }],
      }),
    BillingCalculationError,
  );
});

test("token-crypto generates 256-bit tokens, hashes deterministically, encrypts safely", () => {
  const secret = "test-encryption-secret-32-chars-minimum";
  const raw = generateRawPublicToken();
  assert.equal(isValidPublicToken(raw), true);
  assert.equal(isValidPublicToken("short"), false);
  assert.equal(isValidPublicToken("bad/token+with=chars!"), false);

  const hash1 = hashPublicToken(raw);
  const hash2 = hashPublicToken(raw);
  assert.equal(hash1, hash2);
  assert.equal(hash1.length, 64);

  const enc = encryptPublicToken(raw, secret);
  assert.notEqual(enc, raw);
  assert.equal(decryptPublicToken(enc, secret), raw);
  assert.equal(decryptPublicToken(enc, "wrong-secret"), null);
});

test("evaluateQuotationResponse handles approve, reject, expired, and double approval", () => {
  const now = new Date("2026-12-28T10:00:00Z");
  const future = "2027-01-10T10:00:00Z";
  const past = "2026-12-01T10:00:00Z";

  assert.equal(
    isQuotationExpired({ valid_until: future }, now),
    false,
  );
  assert.equal(isQuotationExpired({ valid_until: past }, now), true);

  assert.deepEqual(
    evaluateQuotationResponse({
      quotation: { status: "sent", valid_until: future },
      decision: "approve",
      now,
    }),
    { ok: true, code: "APPROVED", status: "approved" },
  );

  assert.deepEqual(
    evaluateQuotationResponse({
      quotation: { status: "viewed", valid_until: future },
      decision: "reject",
      now,
    }),
    { ok: true, code: "REJECTED", status: "rejected" },
  );

  assert.equal(
    evaluateQuotationResponse({
      quotation: { status: "approved", valid_until: future },
      decision: "approve",
      now,
    }).code,
    "ALREADY_DECIDED",
  );

  assert.equal(
    evaluateQuotationResponse({
      quotation: { status: "sent", valid_until: past },
      decision: "approve",
      now,
    }).code,
    "EXPIRED",
  );

  assert.equal(
    evaluateQuotationResponse({
      quotation: { status: "draft", valid_until: future },
      decision: "approve",
      now,
    }).code,
    "INVALID_STATUS",
  );

  assert.equal(
    evaluateQuotationResponse({
      quotation: { status: "cancelled", valid_until: future },
      decision: "approve",
      now,
    }).code,
    "INVALID_STATUS",
  );
});

test("quotationCreateSchema normalizes YYYY-MM-DD validUntil and cancel schema works", () => {
  const parsed = quotationCreateSchema.parse({
    clientId: "550e8400-e29b-41d4-a716-446655440000",
    projectName: "Sistem Booking Studio",
    quotationDate: "2026-12-28",
    validUntil: "2027-01-11",
    paymentScheme: "dp",
    dpPercentage: 40,
    discountIdr: 500_000,
    taxEnabled: true,
    taxRate: 11,
    items: [
      { itemName: "Design", quantity: 1, unitPriceIdr: 2_000_000 },
      { itemName: "Backend & Booking Engine", quantity: 1, unitPriceIdr: 8_000_000 },
    ],
  });

  assert.equal(parsed.validUntil, "2027-01-11T23:59:59+07:00");
  const totals = calculateDocumentTotals({
    items: parsed.items,
    discountIdr: parsed.discountIdr,
    taxEnabled: parsed.taxEnabled,
    taxRate: parsed.taxRate,
  });
  assert.equal(totals.subtotalIdr, 10_000_000);
  assert.equal(totals.discountIdr, 500_000);
  assert.equal(totals.taxIdr, 1_045_000);
  assert.equal(totals.totalIdr, 10_545_000);

  assert.equal(
    quotationCancelSchema.parse({ reason: "Permintaan dibatalkan klien" }).reason,
    "Permintaan dibatalkan klien",
  );
  assert.equal(/^QT-\d{4}-\d{4,}$/.test("QT-2026-0001"), true);
});
