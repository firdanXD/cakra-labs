import test from "node:test";
import assert from "node:assert/strict";
import {
  computeMidtransSignature,
  parseMidtransGrossAmountIdr,
  verifyMidtransSignature,
} from "../lib/midtrans/signature.js";

test("verifyMidtransSignature validates exact SHA-512 signature", () => {
  const serverKey = "SB-Mid-server-test-key-12345";
  const payload = {
    orderId: "INV-2026-0001-1735368000",
    statusCode: "200",
    grossAmount: "3000000.00",
    serverKey,
  };

  const validSig = computeMidtransSignature(payload);
  assert.equal(
    verifyMidtransSignature({ ...payload, signatureKey: validSig }),
    true,
  );
  assert.equal(
    verifyMidtransSignature({
      ...payload,
      signatureKey: validSig.toUpperCase(),
    }),
    true,
  );
});

test("verifyMidtransSignature rejects tampered amount, orderId, or signature", () => {
  const serverKey = "SB-Mid-server-test-key-12345";
  const sig = computeMidtransSignature({
    orderId: "INV-2026-0001-1",
    statusCode: "200",
    grossAmount: "3000000.00",
    serverKey,
  });

  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-1",
      statusCode: "200",
      grossAmount: "100.00",
      signatureKey: sig,
      serverKey,
    }),
    false,
  );
  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-2",
      statusCode: "200",
      grossAmount: "3000000.00",
      signatureKey: sig,
      serverKey,
    }),
    false,
  );
  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-1",
      statusCode: "200",
      grossAmount: "3000000.00",
      signatureKey: "not-a-valid-signature",
      serverKey,
    }),
    false,
  );
  assert.equal(
    verifyMidtransSignature({
      orderId: "INV-2026-0001-1",
      statusCode: "200",
      grossAmount: "3000000.00",
      signatureKey: "",
      serverKey,
    }),
    false,
  );
});

test("parseMidtransGrossAmountIdr parses valid IDR amounts only", () => {
  assert.equal(parseMidtransGrossAmountIdr("3000000.00"), 3_000_000);
  assert.equal(parseMidtransGrossAmountIdr("500000"), 500_000);
  assert.equal(parseMidtransGrossAmountIdr(7500000), 7_500_000);
  assert.equal(parseMidtransGrossAmountIdr("3000000.50"), null);
  assert.equal(parseMidtransGrossAmountIdr("-1000.00"), null);
  assert.equal(parseMidtransGrossAmountIdr("abc"), null);
});
