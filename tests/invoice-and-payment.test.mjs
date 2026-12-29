import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildMidtransOrderId,
  buildMidtransSnapPayload,
  calculateQuotationPaymentProgress,
  calculateVerifiedTransactionNetPaidIdr,
  isInvoicePayable,
  isMidtransStatusPaid,
  isPublicInvoiceTokenExpired,
  reconcilePaymentTransition,
  validatePublicInvoiceAccess,
  validateQuotationInvoicing,
} from "../lib/billing/invoice-logic.js";
import {
  decryptPublicToken,
  encryptPublicToken,
  generateRawPublicToken,
  hashPublicToken,
  isValidPublicToken,
} from "../lib/billing/token-crypto.js";
import {
  invoiceCancelSchema,
  midtransWebhookSchema,
  quotationConvertToInvoiceSchema,
} from "../lib/billing/validators.js";
import {
  buildMidtransWebhookIdempotencyKey,
  computeMidtransSignature,
  extractMidtransRefundAmountIdr,
  parseMidtransTimestamp,
  prepareMidtransRpcParams,
  verifyMidtransSignature,
} from "../lib/midtrans/signature.js";

test("validateQuotationInvoicing enforces approval, duplicate prevention, and total cap", () => {
  const draftQ = { status: "draft", total_idr: 10_000_000 };
  assert.equal(
    validateQuotationInvoicing({ quotation: draftQ, proposedTotalIdr: 10_000_000 }).code,
    "QUOTATION_NOT_APPROVED",
  );

  const approvedQ = { status: "approved", total_idr: 10_000_000 };
  // Full payment allowed once
  assert.equal(
    validateQuotationInvoicing({
      quotation: approvedQ,
      existingInvoices: [],
      invoiceType: "full",
      proposedTotalIdr: 10_000_000,
    }).ok,
    true,
  );
  // Duplicate full payment blocked
  assert.equal(
    validateQuotationInvoicing({
      quotation: approvedQ,
      existingInvoices: [{ invoice_type: "full", total_idr: 10_000_000, status: "sent" }],
      invoiceType: "full",
      proposedTotalIdr: 10_000_000,
    }).code,
    "DUPLICATE_INVOICE",
  );
  // Cannot create DP when full already exists
  assert.equal(
    validateQuotationInvoicing({
      quotation: approvedQ,
      existingInvoices: [{ invoice_type: "full", total_idr: 10_000_000, status: "paid" }],
      invoiceType: "dp",
      proposedTotalIdr: 3_000_000,
    }).code,
    "DUPLICATE_INVOICE",
  );
  // Cancelled full invoice does not block new invoice
  assert.equal(
    validateQuotationInvoicing({
      quotation: approvedQ,
      existingInvoices: [{ invoice_type: "full", total_idr: 10_000_000, status: "cancelled" }],
      invoiceType: "dp",
      proposedTotalIdr: 3_000_000,
    }).ok,
    true,
  );
  // Milestones: DP 3jt + Termin 4jt + Final 3jt allowed; extra 1jt blocked
  assert.equal(
    validateQuotationInvoicing({
      quotation: { status: "converted", total_idr: 10_000_000 },
      existingInvoices: [
        { invoice_type: "dp", total_idr: 3_000_000, status: "paid" },
        { invoice_type: "milestone", total_idr: 4_000_000, status: "sent" },
      ],
      invoiceType: "final",
      proposedTotalIdr: 3_000_000,
    }).ok,
    true,
  );
  assert.equal(
    validateQuotationInvoicing({
      quotation: { status: "converted", total_idr: 10_000_000 },
      existingInvoices: [
        { invoice_type: "dp", total_idr: 3_000_000, status: "paid" },
        { invoice_type: "milestone", total_idr: 4_000_000, status: "sent" },
      ],
      invoiceType: "final",
      proposedTotalIdr: 4_000_000,
    }).code,
    "EXCEEDS_QUOTATION_TOTAL",
  );
  // Zero / negative amount blocked
  assert.equal(
    validateQuotationInvoicing({
      quotation: approvedQ,
      invoiceType: "dp",
      proposedTotalIdr: 0,
    }).code,
    "INVALID_AMOUNT",
  );
});

test("isInvoicePayable allows payable unpaid invoices and blocks draft/paid/cancelled/expired", () => {
  assert.equal(
    isInvoicePayable({ status: "sent", total_idr: 3_000_000, paid_idr: 0, remaining_idr: 3_000_000 }).payable,
    true,
  );
  assert.equal(
    isInvoicePayable({ status: "partially_paid", total_idr: 10_000_000, paid_idr: 3_000_000, remaining_idr: 7_000_000 }).payable,
    true,
  );
  assert.equal(
    isInvoicePayable({ status: "draft", total_idr: 3_000_000, paid_idr: 0, remaining_idr: 3_000_000 }).code,
    "INVALID_STATUS",
  );
  assert.equal(
    isInvoicePayable({ status: "paid", total_idr: 3_000_000, paid_idr: 3_000_000, remaining_idr: 0 }).code,
    "ALREADY_PAID",
  );
  assert.equal(
    isInvoicePayable({ status: "cancelled", total_idr: 3_000_000, paid_idr: 0, remaining_idr: 3_000_000 }).code,
    "CANCELLED",
  );
  assert.equal(
    isInvoicePayable({ status: "expired", total_idr: 3_000_000, paid_idr: 0, remaining_idr: 3_000_000 }).code,
    "EXPIRED",
  );
});

test("reconcilePaymentTransition handles full, partial, pending, expired, mismatch, and no-downgrade", () => {
  assert.equal(isMidtransStatusPaid("settlement"), true);
  assert.equal(isMidtransStatusPaid("capture", "accept"), true);
  assert.equal(isMidtransStatusPaid("capture", "challenge"), false);
  assert.equal(isMidtransStatusPaid("pending"), false);

  // Pending
  const pending = reconcilePaymentTransition({
    currentTxStatus: "created",
    incomingStatus: "pending",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "3000000.00",
    invoiceTotalIdr: 3_000_000,
    invoiceStatus: "sent",
  });
  assert.equal(pending.newInvoiceStatus, "pending");
  assert.equal(pending.newPaidIdr, 0);

  // Full settlement
  const paid = reconcilePaymentTransition({
    currentTxStatus: "pending",
    incomingStatus: "settlement",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "3000000.00",
    invoiceTotalIdr: 3_000_000,
    invoiceStatus: "pending",
  });
  assert.equal(paid.newInvoiceStatus, "paid");
  assert.equal(paid.newPaidIdr, 3_000_000);
  assert.equal(paid.newRemainingIdr, 0);

  // Partial payment
  const partial = reconcilePaymentTransition({
    currentTxStatus: "created",
    incomingStatus: "settlement",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "3000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "sent",
  });
  assert.equal(partial.newInvoiceStatus, "partially_paid");
  assert.equal(partial.newRemainingIdr, 7_000_000);

  // Amount mismatch rejected
  const mismatch = reconcilePaymentTransition({
    currentTxStatus: "pending",
    incomingStatus: "settlement",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "100.00",
    invoiceTotalIdr: 3_000_000,
    invoiceStatus: "pending",
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.code, "AMOUNT_MISMATCH");

  // No downgrade from settlement on late pending/expire
  const latePending = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    incomingStatus: "expire",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "3000000.00",
    invoiceTotalIdr: 3_000_000,
    invoiceStatus: "paid",
  });
  assert.equal(latePending.code, "DOWNGRADE_IGNORED");
  assert.equal(latePending.newInvoiceStatus, "paid");
  assert.equal(latePending.newTxStatus, "settlement");

  // Expired unpaid transaction resets pending invoice to unpaid for retry
  const expired = reconcilePaymentTransition({
    currentTxStatus: "pending",
    incomingStatus: "expire",
    expectedAmountIdr: 3_000_000,
    incomingGrossAmount: "3000000.00",
    invoiceTotalIdr: 3_000_000,
    invoiceStatus: "pending",
  });
  assert.equal(expired.newInvoiceStatus, "unpaid");
});

test("buildMidtransSnapPayload matches official Snap API contract and orderId length cap", () => {
  const orderId = buildMidtransOrderId("INV-2026-0001", "1735368000");
  assert.ok(orderId.length <= 50);

  const payload = buildMidtransSnapPayload({
    invoice: {
      invoice_number: "INV-2026-0001",
      project_name: "Pengembangan Website Bisnis Sangat Panjang Sekali Untuk Pengujian Batas Karakter",
      milestone_label: "Down Payment (DP 30%)",
    },
    client: {
      name: "Budi Santoso",
      email: "budi@example.com",
      phone: "081234567890",
    },
    orderId,
    amountIdr: 3_000_000,
    siteUrl: "https://cakralabs.id",
  });

  assert.equal(payload.transaction_details.order_id, orderId);
  assert.equal(payload.transaction_details.gross_amount, 3_000_000);
  const sum = payload.item_details.reduce((s, it) => s + it.price * it.quantity, 0);
  assert.equal(sum, payload.transaction_details.gross_amount);
  assert.ok(payload.item_details[0].name.length <= 50);
  assert.ok(payload.callbacks.finish.startsWith("https://cakralabs.id/payment/success?order_id="));
  assert.equal(payload.customer_details.first_name, "Budi");
  assert.equal(payload.customer_details.last_name, "Santoso");
});

test("webhook signature verification, token security, and conversion validators", () => {
  const serverKey = "SB-Mid-server-unit-test-key";
  const sig = computeMidtransSignature({
    orderId: "INV-2026-0001-1234",
    statusCode: "200",
    grossAmount: "3000000.00",
    serverKey,
  });
  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-1234",
      statusCode: "200",
      grossAmount: "3000000.00",
      signatureKey: sig,
      serverKey,
    }),
    true,
  );
  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-1234",
      statusCode: "200",
      grossAmount: "3000000.00",
      signatureKey: "0".repeat(128),
      serverKey,
    }),
    false,
  );

  // Invoice public token crypto
  const token = generateRawPublicToken();
  assert.equal(isValidPublicToken(token), true);
  assert.equal(hashPublicToken(token).length, 64);
  const enc = encryptPublicToken(token, "unit-secret-key-for-invoice-token");
  assert.equal(decryptPublicToken(enc, "unit-secret-key-for-invoice-token"), token);

  assert.equal(
    quotationConvertToInvoiceSchema.safeParse({ invoiceType: "milestone" }).success,
    false,
  );
  assert.equal(
    quotationConvertToInvoiceSchema.safeParse({
      invoiceType: "milestone",
      percentage: 40,
      dueDate: "2027-01-15",
    }).success,
    true,
  );
  assert.equal(
    invoiceCancelSchema.parse({ reason: "Revisi termin" }).reason,
    "Revisi termin",
  );
});

test("extractMidtransRefundAmountIdr & buildMidtransWebhookIdempotencyKey handle cumulative refunds", () => {
  assert.equal(
    extractMidtransRefundAmountIdr({ refund_amount: "250000.00" }),
    250_000,
  );
  assert.equal(
    extractMidtransRefundAmountIdr({
      refunds: [
        { refund_amount: "100000.00", refund_chargeback_id: 11 },
        { refund_amount: "150000.00", refund_chargeback_id: 12 },
      ],
    }),
    250_000,
  );
  assert.equal(extractMidtransRefundAmountIdr({}), null);
  assert.equal(extractMidtransRefundAmountIdr({ refund_amount: "-100" }), null);
  assert.equal(extractMidtransRefundAmountIdr({ refund_amount: "abc" }), null);
  assert.equal(
    extractMidtransRefundAmountIdr({
      refunds: [
        { refund_amount: "100000.00" },
        { refund_amount: "invalid" },
      ],
    }),
    null,
  );

  // Distinct cumulative partial refunds must NOT collide on idempotency key
  const key1 = buildMidtransWebhookIdempotencyKey(
    {
      order_id: "INV-2026-0001-1",
      transaction_status: "partial_refund",
      status_code: "200",
      fraud_status: "accept",
      refunds: [{ refund_chargeback_id: 101 }],
    },
    250_000,
  );
  const key2 = buildMidtransWebhookIdempotencyKey(
    {
      order_id: "INV-2026-0001-1",
      transaction_status: "partial_refund",
      status_code: "200",
      fraud_status: "accept",
      refunds: [{ refund_chargeback_id: 102 }, { refund_chargeback_id: 101 }],
    },
    600_000,
  );
  const key2Dup = buildMidtransWebhookIdempotencyKey(
    {
      order_id: "INV-2026-0001-1",
      transaction_status: "partial_refund",
      status_code: "200",
      fraud_status: "accept",
      refunds: [{ refund_chargeback_id: 101 }, { refund_chargeback_id: 102 }],
    },
    600_000,
  );
  assert.notEqual(key1, key2);
  assert.equal(key2, key2Dup);

  // midtransWebhookSchema accepts refund_amount and refunds array
  const parsed = midtransWebhookSchema.safeParse({
    order_id: "INV-2026-0001-1",
    status_code: "200",
    gross_amount: "1000000.00",
    signature_key: "a".repeat(128),
    transaction_status: "partial_refund",
    refund_amount: "250000.00",
    refunds: [{ refund_chargeback_id: 101, refund_amount: "250000.00" }],
  });
  assert.equal(parsed.success, true);
});

test("reconcilePaymentTransition handles partial_refund accurately and enforces strict transitions", () => {
  // Single-stage partial refund retains net paid amount (NOT 0!)
  const pr1 = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    currentFraudStatus: "accept",
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 2_000_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "paid",
  });
  assert.equal(pr1.ok, true);
  assert.equal(pr1.newTxStatus, "partial_refund");
  assert.equal(pr1.newRefundedIdr, 2_000_000);
  assert.equal(pr1.newPaidIdr, 8_000_000);
  assert.equal(pr1.newRemainingIdr, 2_000_000);
  assert.equal(pr1.newInvoiceStatus, "partially_paid");
  assert.equal(pr1.clearPaidAt, true);

  // Multi-stage cumulative partial refund (2jt -> 5jt)
  const pr2 = reconcilePaymentTransition({
    currentTxStatus: "partial_refund",
    currentRefundedIdr: 2_000_000,
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 5_000_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "partially_paid",
  });
  assert.equal(pr2.newTxStatus, "partial_refund");
  assert.equal(pr2.newRefundedIdr, 5_000_000);
  assert.equal(pr2.newPaidIdr, 5_000_000);
  assert.equal(pr2.newInvoiceStatus, "partially_paid");

  // Stale / out-of-order lower partial refund ignored
  const prStale = reconcilePaymentTransition({
    currentTxStatus: "partial_refund",
    currentRefundedIdr: 5_000_000,
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 2_000_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "partially_paid",
  });
  assert.equal(prStale.code, "DOWNGRADE_IGNORED");
  assert.equal(prStale.newRefundedIdr, 5_000_000);
  assert.equal(prStale.newPaidIdr, 5_000_000);

  // Partial refund totaling 100% promotes to terminal refund
  const prFull = reconcilePaymentTransition({
    currentTxStatus: "partial_refund",
    currentRefundedIdr: 5_000_000,
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 10_000_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "partially_paid",
    dueDate: "2020-01-01T00:00:00Z",
    now: new Date("2026-12-28T00:00:00Z"),
  });
  assert.equal(prFull.newTxStatus, "refund");
  assert.equal(prFull.newRefundedIdr, 10_000_000);
  assert.equal(prFull.newPaidIdr, 0);
  assert.equal(prFull.newInvoiceStatus, "overdue");
  assert.equal(prFull.clearPaidAt, true);

  // Multi-transaction invoice: settled 3jt + partial_refund 1jt on 7jt = 9jt net paid
  const multi = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 1_000_000,
    expectedAmountIdr: 7_000_000,
    incomingGrossAmount: "7000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "paid",
    otherSettledSumIdr: 3_000_000,
  });
  assert.equal(multi.newPaidIdr, 9_000_000);
  assert.equal(multi.newRemainingIdr, 1_000_000);
  assert.equal(multi.newInvoiceStatus, "partially_paid");

  // Missing or invalid refund amount rejected (never assume 100% refunded)
  const missingRef = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: null,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "paid",
  });
  assert.equal(missingRef.ok, false);
  assert.equal(missingRef.code, "INVALID_REFUND_AMOUNT");

  const overRef = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 12_000_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "paid",
  });
  assert.equal(overRef.ok, false);
  assert.equal(overRef.code, "INVALID_REFUND_AMOUNT");

  // Full refund is strictly terminal against late settlement, capture, partial_refund, pending, expire
  for (const lateStatus of ["settlement", "capture", "partial_refund", "pending", "expire"]) {
    const blocked = reconcilePaymentTransition({
      currentTxStatus: "refund",
      currentRefundedIdr: 5_000_000,
      incomingStatus: lateStatus,
      incomingRefundAmountIdr: 2_000_000,
      expectedAmountIdr: 5_000_000,
      incomingGrossAmount: "5000000.00",
      invoiceTotalIdr: 5_000_000,
      invoiceStatus: "unpaid",
    });
    assert.equal(blocked.code, "DOWNGRADE_IGNORED");
    assert.equal(blocked.newTxStatus, "refund");
    assert.equal(blocked.newRefundedIdr, 5_000_000);
    assert.equal(blocked.newPaidIdr, 0);
  }

  // Partial refund blocks late settlement, capture, pending
  for (const lateStatus of ["settlement", "capture", "pending"]) {
    const blocked = reconcilePaymentTransition({
      currentTxStatus: "partial_refund",
      currentRefundedIdr: 2_000_000,
      incomingStatus: lateStatus,
      expectedAmountIdr: 10_000_000,
      incomingGrossAmount: "10000000.00",
      invoiceTotalIdr: 10_000_000,
      invoiceStatus: "partially_paid",
    });
    assert.equal(blocked.code, "DOWNGRADE_IGNORED");
    assert.equal(blocked.newTxStatus, "partial_refund");
    assert.equal(blocked.newPaidIdr, 8_000_000);
  }

  // Out-of-order: partial_refund arrives before settlement -> net paid stays accurate
  const oooFirst = reconcilePaymentTransition({
    currentTxStatus: "created",
    incomingStatus: "partial_refund",
    incomingRefundAmountIdr: 2_500_000,
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: "sent",
  });
  assert.equal(oooFirst.newTxStatus, "partial_refund");
  assert.equal(oooFirst.newPaidIdr, 7_500_000);
  const oooSecond = reconcilePaymentTransition({
    currentTxStatus: oooFirst.newTxStatus,
    currentRefundedIdr: oooFirst.newRefundedIdr,
    incomingStatus: "settlement",
    expectedAmountIdr: 10_000_000,
    incomingGrossAmount: "10000000.00",
    invoiceTotalIdr: 10_000_000,
    invoiceStatus: oooFirst.newInvoiceStatus,
  });
  assert.equal(oooSecond.code, "DOWNGRADE_IGNORED");
  assert.equal(oooSecond.newPaidIdr, 7_500_000);

  // Settlement blocks late capture; terminal failure blocks late pending
  assert.equal(
    reconcilePaymentTransition({
      currentTxStatus: "settlement",
      incomingStatus: "capture",
      incomingFraudStatus: "accept",
      expectedAmountIdr: 3_000_000,
      incomingGrossAmount: "3000000.00",
      invoiceTotalIdr: 3_000_000,
      invoiceStatus: "paid",
    }).code,
    "DOWNGRADE_IGNORED",
  );
  for (const term of ["expire", "cancel", "deny", "failure"]) {
    assert.equal(
      reconcilePaymentTransition({
        currentTxStatus: term,
        incomingStatus: "pending",
        expectedAmountIdr: 3_000_000,
        incomingGrossAmount: "3000000.00",
        invoiceTotalIdr: 3_000_000,
        invoiceStatus: "unpaid",
      }).code,
      "DOWNGRADE_IGNORED",
    );
  }
});

test("public invoice token expiration validation and centralized route enforcement", () => {
  const now = new Date("2026-12-28T12:00:00Z");

  assert.equal(
    isPublicInvoiceTokenExpired(
      { public_token_expires_at: "2026-12-28T11:59:59Z" },
      now,
    ),
    true,
  );
  assert.equal(
    isPublicInvoiceTokenExpired(
      { public_token_expires_at: "2026-12-28T12:00:00Z" },
      now,
    ),
    true,
  );
  assert.equal(
    isPublicInvoiceTokenExpired(
      { public_token_expires_at: "2026-12-29T00:00:00Z" },
      now,
    ),
    false,
  );
  assert.equal(
    isPublicInvoiceTokenExpired({ public_token_expires_at: "not-a-date" }, now),
    true,
  );
  assert.equal(
    isPublicInvoiceTokenExpired({ public_token_expires_at: null }, now),
    false,
  );

  assert.deepEqual(validatePublicInvoiceAccess(null, now), {
    ok: false,
    reason: "not_found",
  });
  assert.deepEqual(
    validatePublicInvoiceAccess(
      { status: "draft", public_token_expires_at: "2027-01-01T00:00:00Z" },
      now,
    ),
    { ok: false, reason: "not_found" },
  );
  assert.deepEqual(
    validatePublicInvoiceAccess(
      { status: "sent", public_token_expires_at: "2026-01-01T00:00:00Z" },
      now,
    ),
    { ok: false, reason: "expired" },
  );
  assert.deepEqual(
    validatePublicInvoiceAccess(
      { status: "sent", public_token_expires_at: "2027-01-01T00:00:00Z" },
      now,
    ),
    { ok: true, reason: "valid" },
  );

  // Verify all 4 public invoice API routes delegate to invoice-service.js and return 410 TOKEN_EXPIRED
  const root = process.cwd();
  const routeFiles = [
    "app/api/invoices/[token]/route.js",
    "app/api/invoices/[token]/pdf/route.js",
    "app/api/invoices/[token]/pay/route.js",
    "app/api/invoices/[token]/status/route.js",
  ];
  for (const rel of routeFiles) {
    const src = readFileSync(path.join(root, rel), "utf8");
    assert.match(src, /from "@\/lib\/billing\/invoice-service"/, `${rel} must use invoice-service.js`);
    assert.match(src, /TOKEN_EXPIRED/, `${rel} must return TOKEN_EXPIRED`);
    assert.match(src, /410/, `${rel} must return HTTP 410 for expired token`);
    assert.doesNotMatch(src, /from\("invoices"\)/, `${rel} must not bypass invoice-service.js`);
  }
});

test("migration 005 static security audit checks", () => {
  const sql = readFileSync(
    path.join(process.cwd(), "supabase/migrations/005_invoice_payment_enhancements.sql"),
    "utf8",
  );

  // Narrow CHECK constraint replacement only (never broad LIKE '%status%' or \mstatus\M)
  assert.doesNotMatch(sql, /LIKE '%status%'/);
  assert.doesNotMatch(sql, /\\mstatus\\M/);
  assert.match(sql, /c\.conkey = ARRAY\[a\.attnum\]/);
  assert.match(sql, /status\\s\*=\\s\*ANY\\s\*\\\(/);

  // Refund tracking column & constraints
  assert.match(sql, /ADD COLUMN IF NOT EXISTS refunded_amount_idr BIGINT NOT NULL DEFAULT 0/);
  assert.match(sql, /payment_transactions_refunded_lte_gross_check/);
  assert.match(sql, /p_refund_amount_idr BIGINT DEFAULT NULL/);
  assert.match(sql, /OR transaction_status = 'partial_refund'/);
  assert.match(sql, /GREATEST\(gross_amount_idr - COALESCE\(refunded_amount_idr, 0\), 0\)/);

  // Security definer & atomic idempotency
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = public, pg_temp/);
  assert.match(sql, /ON CONFLICT \(idempotency_key\) DO NOTHING/);
  assert.match(sql, /IF v_tx\.transaction_status = 'refund' THEN/);
  assert.match(sql, /IF v_tx\.transaction_status = 'partial_refund'/);

  // Zero destructive operations
  assert.doesNotMatch(sql, /\bDROP TABLE\b/i);
  assert.doesNotMatch(sql, /\bTRUNCATE\b/i);
});

test("Midtrans Status API reconciliation shares exact idempotency key and prevents double-counting", () => {
  const serverKey = "Mid-server-unit-test-reconcile";
  const orderId = "INV-2026-0001-1798446053";
  const grossAmount = "150000.00";
  const statusCode = "200";
  const sig = computeMidtransSignature({
    orderId,
    statusCode,
    grossAmount,
    serverKey,
  });

  const statusApiPayload = {
    status_code: statusCode,
    status_message: "Success, transaction is found",
    transaction_id: "c99c6073-b357-4a39-badf-90ad103b891f",
    order_id: orderId,
    gross_amount: grossAmount,
    currency: "IDR",
    payment_type: "qris",
    transaction_time: "2026-12-28 15:21:15",
    transaction_status: "settlement",
    fraud_status: "accept",
    settlement_time: "2026-12-28 15:25:02",
    expiry_time: "2026-12-29 15:21:15",
    signature_key: sig,
  };

  const reconciled = prepareMidtransRpcParams({
    payload: statusApiPayload,
    serverKey,
    expectedOrderId: orderId,
    expectedAmountIdr: 150_000,
    requireSignature: false,
    source: "midtrans_status_api",
  });
  assert.equal(reconciled.ok, true);
  assert.equal(reconciled.signatureVerified, true);
  assert.equal(reconciled.grossAmountIdr, 150_000);
  assert.equal(reconciled.rpcParams.p_transaction_status, "settlement");
  assert.equal(reconciled.rpcParams.p_payment_type, "qris");
  assert.equal(
    reconciled.rpcParams.p_settlement_time,
    parseMidtransTimestamp("2026-12-28 15:25:02"),
  );
  assert.equal(reconciled.rpcParams.p_payload.source, "midtrans_status_api");

  // Delayed webhook for the exact same settlement produces the EXACT SAME idempotency_key
  const fromWebhook = prepareMidtransRpcParams({
    payload: statusApiPayload,
    serverKey,
    requireSignature: true,
    source: "webhook",
  });
  assert.equal(fromWebhook.ok, true);
  assert.equal(fromWebhook.idempotencyKey, reconciled.idempotencyKey);
  assert.equal(
    fromWebhook.rpcParams.p_idempotency_key,
    reconciled.rpcParams.p_idempotency_key,
  );

  // Security rejections during reconciliation
  assert.equal(
    prepareMidtransRpcParams({
      payload: { ...statusApiPayload, signature_key: "f".repeat(128) },
      serverKey,
      expectedOrderId: orderId,
      expectedAmountIdr: 150_000,
      requireSignature: false,
      source: "midtrans_status_api",
    }).code,
    "INVALID_SIGNATURE",
  );
  assert.equal(
    prepareMidtransRpcParams({
      payload: statusApiPayload,
      serverKey,
      expectedOrderId: "INV-2026-9999-1",
      expectedAmountIdr: 150_000,
      requireSignature: false,
      source: "midtrans_status_api",
    }).code,
    "ORDER_ID_MISMATCH",
  );
  assert.equal(
    prepareMidtransRpcParams({
      payload: statusApiPayload,
      serverKey,
      expectedOrderId: orderId,
      expectedAmountIdr: 200_000,
      requireSignature: false,
      source: "midtrans_status_api",
    }).code,
    "AMOUNT_MISMATCH",
  );

  // Reconciling an already-settled transaction MUST NOT double-count paid_idr
  const repeatSettlement = reconcilePaymentTransition({
    currentTxStatus: "settlement",
    currentFraudStatus: "accept",
    incomingStatus: "settlement",
    incomingFraudStatus: "accept",
    expectedAmountIdr: 150_000,
    incomingGrossAmount: "150000.00",
    invoiceTotalIdr: 150_000,
    invoiceStatus: "paid",
    otherSettledSumIdr: 0,
  });
  assert.equal(repeatSettlement.ok, true);
  assert.equal(repeatSettlement.newPaidIdr, 150_000);
  assert.equal(repeatSettlement.newRemainingIdr, 0);
  assert.equal(repeatSettlement.newInvoiceStatus, "paid");

  // Delayed pending/expire after settlement MUST NOT downgrade invoice or double-count
  for (const late of ["pending", "expire", "cancel", "deny"]) {
    const blocked = reconcilePaymentTransition({
      currentTxStatus: "settlement",
      currentFraudStatus: "accept",
      incomingStatus: late,
      expectedAmountIdr: 150_000,
      incomingGrossAmount: "150000.00",
      invoiceTotalIdr: 150_000,
      invoiceStatus: "paid",
      otherSettledSumIdr: 0,
    });
    assert.equal(blocked.code, "DOWNGRADE_IGNORED");
    assert.equal(blocked.newPaidIdr, 150_000);
    assert.equal(blocked.newInvoiceStatus, "paid");
  }

  // Structural verification of admin reconciliation endpoint
  const reconcileRoute = readFileSync(
    path.join(process.cwd(), "app/api/admin/transactions/[id]/reconcile/route.js"),
    "utf8",
  );
  assert.match(reconcileRoute, /requireAdmin\(\)/);
  assert.match(reconcileRoute, /getTransactionStatus\(tx\.order_id\)/);
  assert.match(reconcileRoute, /prepareMidtransRpcParams/);
  assert.match(reconcileRoute, /process_midtrans_webhook/);
  assert.match(reconcileRoute, /writeAuditLog/);
});

test("calculateQuotationPaymentProgress covers all statuses, refunds, cancellations, and rounding", () => {
  const quotation = { total_idr: 500_000 };

  // Helper net paid calculation
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "settlement",
      gross_amount_idr: 150_000,
      refunded_amount_idr: 0,
    }),
    150_000,
  );
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "capture",
      fraud_status: "accept",
      gross_amount_idr: 200_000,
    }),
    200_000,
  );
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "capture",
      fraud_status: "challenge",
      gross_amount_idr: 200_000,
    }),
    0,
  );
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "partial_refund",
      gross_amount_idr: 350_000,
      refunded_amount_idr: 100_000,
    }),
    250_000,
  );
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "refund",
      gross_amount_idr: 350_000,
      refunded_amount_idr: 350_000,
    }),
    0,
  );
  assert.equal(
    calculateVerifiedTransactionNetPaidIdr({
      transaction_status: "pending",
      gross_amount_idr: 150_000,
    }),
    0,
  );

  // 1. Belum Ditagihkan (no invoices, or only cancelled/expired invoices)
  const none = calculateQuotationPaymentProgress({
    quotation,
    invoices: [],
    transactions: [],
  });
  assert.equal(none.paymentStatus, "not_invoiced");
  assert.equal(none.paymentPercentage, 0);
  assert.equal(none.activeInvoiceCount, 0);
  assert.equal(none.activeInvoicedIdr, 0);
  assert.equal(none.paidIdr, 0);
  assert.equal(none.uninvoicedIdr, 500_000);
  assert.equal(none.unpaidIdr, 500_000);
  assert.equal(none.isFullyPaid, false);

  const onlyCancelled = calculateQuotationPaymentProgress({
    quotation,
    invoices: [
      { id: "c1", total_idr: 500_000, status: "cancelled" },
      { id: "e1", total_idr: 200_000, status: "expired" },
    ],
    transactions: [],
  });
  assert.equal(onlyCancelled.paymentStatus, "not_invoiced");
  assert.equal(onlyCancelled.activeInvoiceCount, 0);
  assert.equal(onlyCancelled.cancelledInvoiceCount, 2);
  assert.equal(onlyCancelled.activeInvoicedIdr, 0);
  assert.equal(onlyCancelled.uninvoicedIdr, 500_000);

  // 2. Menunggu Pembayaran (active invoices with only unverified transactions)
  const awaiting = calculateQuotationPaymentProgress({
    quotation,
    invoices: [{ id: "inv-1", total_idr: 150_000, status: "pending" }],
    transactions: [
      {
        invoice_id: "inv-1",
        gross_amount_idr: 150_000,
        transaction_status: "pending",
      },
      {
        invoice_id: "inv-1",
        gross_amount_idr: 150_000,
        transaction_status: "capture",
        fraud_status: "challenge",
      },
    ],
  });
  assert.equal(awaiting.paymentStatus, "awaiting_payment");
  assert.equal(awaiting.paymentPercentage, 0);
  assert.equal(awaiting.activeInvoicedIdr, 150_000);
  assert.equal(awaiting.uninvoicedIdr, 350_000);
  assert.equal(awaiting.unpaidIdr, 500_000);
  assert.equal(awaiting.unpaidInvoicedIdr, 150_000);

  // 3. Dibayar Sebagian (DP Rp150.000 paid of Rp500.000)
  const dpOnly = calculateQuotationPaymentProgress({
    quotation,
    invoices: [{ id: "inv-1", total_idr: 150_000, status: "paid" }],
    transactions: [
      {
        invoice_id: "inv-1",
        gross_amount_idr: 150_000,
        refunded_amount_idr: 0,
        transaction_status: "settlement",
        fraud_status: "accept",
      },
    ],
  });
  assert.equal(dpOnly.paymentStatus, "partially_paid");
  assert.equal(dpOnly.paymentPercentage, 30);
  assert.equal(dpOnly.paidIdr, 150_000);
  assert.equal(dpOnly.uninvoicedIdr, 350_000);
  assert.equal(dpOnly.unpaidIdr, 350_000);
  assert.equal(dpOnly.isFullyPaid, false);

  // 4. Lunas (exact QT-2026-0001 scenario: DP Rp150.000 + Pelunasan Rp350.000)
  const lunas = calculateQuotationPaymentProgress({
    quotation,
    invoices: [
      { id: "inv-1", total_idr: 150_000, status: "paid" },
      { id: "inv-2", total_idr: 350_000, status: "paid" },
    ],
    transactions: [
      {
        invoice_id: "inv-1",
        gross_amount_idr: 150_000,
        refunded_amount_idr: 0,
        transaction_status: "settlement",
        fraud_status: "accept",
      },
      {
        invoice_id: "inv-2",
        gross_amount_idr: 350_000,
        refunded_amount_idr: 0,
        transaction_status: "settlement",
        fraud_status: "accept",
      },
    ],
  });
  assert.equal(lunas.paymentStatus, "paid");
  assert.equal(lunas.paymentPercentage, 100);
  assert.equal(lunas.activeInvoiceCount, 2);
  assert.equal(lunas.activeInvoicedIdr, 500_000);
  assert.equal(lunas.paidIdr, 500_000);
  assert.equal(lunas.uninvoicedIdr, 0);
  assert.equal(lunas.unpaidIdr, 0);
  assert.equal(lunas.unpaidInvoicedIdr, 0);
  assert.equal(lunas.isFullyPaid, true);

  // 5. Pembatalan invoice excluded from active billing
  const withCancelled = calculateQuotationPaymentProgress({
    quotation,
    invoices: [
      { id: "old", total_idr: 500_000, status: "cancelled" },
      { id: "dp", total_idr: 150_000, status: "paid" },
      { id: "final", total_idr: 350_000, status: "sent" },
    ],
    transactions: [
      {
        invoice_id: "dp",
        gross_amount_idr: 150_000,
        refunded_amount_idr: 0,
        transaction_status: "settlement",
      },
    ],
  });
  assert.equal(withCancelled.activeInvoiceCount, 2);
  assert.equal(withCancelled.cancelledInvoiceCount, 1);
  assert.equal(withCancelled.activeInvoicedIdr, 500_000);
  assert.equal(withCancelled.paidIdr, 150_000);
  assert.equal(withCancelled.uninvoicedIdr, 0);
  assert.equal(withCancelled.unpaidIdr, 350_000);
  assert.equal(withCancelled.paymentStatus, "partially_paid");

  // 6. Multiple milestone invoices (invoice tambahan)
  const milestones = calculateQuotationPaymentProgress({
    quotation,
    invoices: [
      { id: "m1", total_idr: 200_000, status: "paid" },
      { id: "m2", total_idr: 150_000, status: "paid" },
      { id: "m3", total_idr: 150_000, status: "sent" },
    ],
    transactions: [
      { invoice_id: "m1", gross_amount_idr: 200_000, transaction_status: "settlement" },
      { invoice_id: "m2", gross_amount_idr: 150_000, transaction_status: "capture", fraud_status: "accept" },
    ],
  });
  assert.equal(milestones.activeInvoiceCount, 3);
  assert.equal(milestones.activeInvoicedIdr, 500_000);
  assert.equal(milestones.paidIdr, 350_000);
  assert.equal(milestones.unpaidIdr, 150_000);
  assert.equal(milestones.paymentPercentage, 70);
  assert.equal(milestones.paymentStatus, "partially_paid");

  // 7. Partial refund reduces net paid accurately
  const partialRef = calculateQuotationPaymentProgress({
    quotation,
    invoices: [
      { id: "inv-1", total_idr: 150_000, status: "paid" },
      { id: "inv-2", total_idr: 350_000, status: "partially_paid" },
    ],
    transactions: [
      { invoice_id: "inv-1", gross_amount_idr: 150_000, refunded_amount_idr: 0, transaction_status: "settlement" },
      { invoice_id: "inv-2", gross_amount_idr: 350_000, refunded_amount_idr: 100_000, transaction_status: "partial_refund" },
    ],
  });
  assert.equal(partialRef.paidIdr, 400_000);
  assert.equal(partialRef.refundedIdr, 100_000);
  assert.equal(partialRef.unpaidIdr, 100_000);
  assert.equal(partialRef.paymentPercentage, 80);
  assert.equal(partialRef.paymentStatus, "partially_paid");
  assert.equal(partialRef.isFullyPaid, false);

  // 8. Full refund drops quotation back to awaiting_payment
  const fullRef = calculateQuotationPaymentProgress({
    quotation,
    invoices: [{ id: "inv-1", total_idr: 500_000, status: "unpaid" }],
    transactions: [
      { invoice_id: "inv-1", gross_amount_idr: 500_000, refunded_amount_idr: 500_000, transaction_status: "refund" },
    ],
  });
  assert.equal(fullRef.paidIdr, 0);
  assert.equal(fullRef.refundedIdr, 500_000);
  assert.equal(fullRef.unpaidIdr, 500_000);
  assert.equal(fullRef.paymentPercentage, 0);
  assert.equal(fullRef.paymentStatus, "awaiting_payment");

  // 9. Settled payment on cancelled invoice excluded from paidIdr & flagged in cancelledPaidIdr
  const cancelledSettled = calculateQuotationPaymentProgress({
    quotation,
    invoices: [{ id: "c-paid", total_idr: 500_000, status: "cancelled" }],
    transactions: [
      { invoice_id: "c-paid", gross_amount_idr: 500_000, refunded_amount_idr: 0, transaction_status: "settlement" },
    ],
  });
  assert.equal(cancelledSettled.paidIdr, 0);
  assert.equal(cancelledSettled.cancelledPaidIdr, 500_000);
  assert.equal(cancelledSettled.paymentStatus, "not_invoiced");
  assert.equal(cancelledSettled.isFullyPaid, false);

  // 10. Percentage rounding guard (499.999 / 500.000 never rounds to 100%)
  const almost = calculateQuotationPaymentProgress({
    quotation,
    invoices: [{ id: "inv-1", total_idr: 500_000, status: "partially_paid" }],
    transactions: [
      { invoice_id: "inv-1", gross_amount_idr: 499_999, refunded_amount_idr: 0, transaction_status: "settlement" },
    ],
  });
  assert.equal(almost.paymentPercentage, 99);
  assert.equal(almost.paymentStatus, "partially_paid");
  assert.equal(almost.isFullyPaid, false);
});
