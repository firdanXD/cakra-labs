import test from "node:test";
import assert from "node:assert/strict";
import {
  BillingCalculationError,
  calculateDocumentTotals,
  calculateLineTotal,
  calculatePercentageAmount,
  calculateRemainingInvoiceAllowance,
} from "../lib/billing/calculations.js";

test("calculateLineTotal computes integer IDR accurately", () => {
  assert.equal(calculateLineTotal(1, 3_500_000), 3_500_000);
  assert.equal(calculateLineTotal(2, 750_000), 1_500_000);
  assert.equal(calculateLineTotal(1.5, 1_000_000), 1_500_000);
  assert.equal(calculateLineTotal(1, 0), 0);
});

test("calculateLineTotal rejects invalid quantity or negative price", () => {
  assert.throws(() => calculateLineTotal(0, 100_000), BillingCalculationError);
  assert.throws(() => calculateLineTotal(-1, 100_000), BillingCalculationError);
  assert.throws(() => calculateLineTotal(1, -500), BillingCalculationError);
});

test("calculateDocumentTotals handles discount without tax", () => {
  const result = calculateDocumentTotals({
    items: [
      { itemName: "Design UI/UX", quantity: 1, unitPriceIdr: 2_500_000 },
      { itemName: "Development", quantity: 1, unitPriceIdr: 7_500_000 },
    ],
    discountIdr: 1_000_000,
    taxEnabled: false,
    taxRate: 11,
  });

  assert.equal(result.subtotalIdr, 10_000_000);
  assert.equal(result.discountIdr, 1_000_000);
  assert.equal(result.taxableBaseIdr, 9_000_000);
  assert.equal(result.taxIdr, 0);
  assert.equal(result.totalIdr, 9_000_000);
  assert.equal(result.taxEnabled, false);
  assert.equal(result.taxRate, 0);
});

test("calculateDocumentTotals applies tax when enabled and clamps discount", () => {
  const taxed = calculateDocumentTotals({
    items: [{ itemName: "Website Bisnis", quantity: 1, unitPriceIdr: 10_000_000 }],
    discountIdr: 0,
    taxEnabled: true,
    taxRate: 11,
  });
  assert.equal(taxed.taxIdr, 1_100_000);
  assert.equal(taxed.totalIdr, 11_100_000);

  const clamped = calculateDocumentTotals({
    items: [{ itemName: "Landing Page", quantity: 1, unitPriceIdr: 500_000 }],
    discountIdr: 999_999,
    taxEnabled: true,
    taxRate: 11,
  });
  assert.equal(clamped.discountIdr, 500_000);
  assert.equal(clamped.taxableBaseIdr, 0);
  assert.equal(clamped.taxIdr, 0);
  assert.equal(clamped.totalIdr, 0);
});

test("calculateDocumentTotals rejects empty items or invalid tax rate", () => {
  assert.throws(
    () => calculateDocumentTotals({ items: [] }),
    BillingCalculationError,
  );
  assert.throws(
    () =>
      calculateDocumentTotals({
        items: [{ itemName: "Item", quantity: 1, unitPriceIdr: 100_000 }],
        taxEnabled: true,
        taxRate: 120,
      }),
    BillingCalculationError,
  );
});

test("milestone/DP allowance prevents over-invoicing", () => {
  assert.equal(calculateRemainingInvoiceAllowance(10_000_000, 3_000_000), 7_000_000);
  assert.equal(calculateRemainingInvoiceAllowance(10_000_000, 10_000_000), 0);
  assert.equal(calculateRemainingInvoiceAllowance(10_000_000, 12_000_000), 0);

  assert.equal(calculatePercentageAmount(10_000_000, 30), 3_000_000);
  assert.equal(calculatePercentageAmount(10_000_000, 40), 4_000_000);
  assert.equal(calculatePercentageAmount(10_000_000, 30), 3_000_000);
});
