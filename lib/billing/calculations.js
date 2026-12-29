/**
 * Pure integer Rupiah calculations for quotations and invoices.
 * Keeps all monetary totals as safe non-negative integers in IDR.
 */

export class BillingCalculationError extends Error {
  constructor(message) {
    super(message);
    this.name = "BillingCalculationError";
    this.code = "INVALID_CALCULATION";
  }
}

function assertNonNegativeFinite(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new BillingCalculationError(
      `${fieldName} harus berupa angka bernilai 0 atau lebih.`,
    );
  }
  return num;
}

export function calculateLineTotal(quantity, unitPriceIdr) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new BillingCalculationError("Quantity harus lebih dari 0.");
  }
  const price = assertNonNegativeFinite(unitPriceIdr, "Harga satuan");
  return Math.round(qty * price);
}

export function calculateDocumentTotals({
  items = [],
  discountIdr = 0,
  taxEnabled = false,
  taxRate = 0,
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new BillingCalculationError("Minimal harus ada 1 item pekerjaan.");
  }

  const normalizedItems = items.map((item, index) => {
    const lineTotalIdr = calculateLineTotal(item.quantity, item.unitPriceIdr);
    return {
      ...item,
      sortOrder: item.sortOrder ?? index,
      quantity: Number(item.quantity),
      unitPriceIdr: Math.round(Number(item.unitPriceIdr)),
      lineTotalIdr,
    };
  });

  const subtotalIdr = normalizedItems.reduce(
    (sum, item) => sum + item.lineTotalIdr,
    0,
  );

  const requestedDiscount = Math.round(
    assertNonNegativeFinite(discountIdr, "Diskon"),
  );
  const clampedDiscountIdr = Math.min(requestedDiscount, subtotalIdr);
  const taxableBaseIdr = Math.max(0, subtotalIdr - clampedDiscountIdr);

  const normalizedTaxRate = assertNonNegativeFinite(taxRate, "Tarif pajak");
  if (normalizedTaxRate > 100) {
    throw new BillingCalculationError("Tarif pajak tidak boleh melebihi 100%.");
  }

  const taxIdr = taxEnabled
    ? Math.round((taxableBaseIdr * normalizedTaxRate) / 100)
    : 0;

  const totalIdr = taxableBaseIdr + taxIdr;

  return {
    items: normalizedItems,
    subtotalIdr,
    discountIdr: clampedDiscountIdr,
    taxableBaseIdr,
    taxEnabled: Boolean(taxEnabled),
    taxRate: taxEnabled ? normalizedTaxRate : 0,
    taxIdr,
    totalIdr,
  };
}

/**
 * Ensures cumulative active invoices (DP + milestones + final) never exceed
 * the agreed quotation total.
 */
export function calculateRemainingInvoiceAllowance(
  quotationTotalIdr,
  existingActiveInvoicesTotalIdr = 0,
) {
  const quotationTotal = Math.round(
    assertNonNegativeFinite(quotationTotalIdr, "Total quotation"),
  );
  const existingTotal = Math.round(
    assertNonNegativeFinite(
      existingActiveInvoicesTotalIdr,
      "Total invoice existing",
    ),
  );
  return Math.max(0, quotationTotal - existingTotal);
}

/**
 * Computes a milestone/DP amount from a percentage of the total in integer IDR.
 */
export function calculatePercentageAmount(totalIdr, percentage) {
  const total = Math.round(assertNonNegativeFinite(totalIdr, "Total"));
  const pct = assertNonNegativeFinite(percentage, "Persentase");
  if (pct > 100) {
    throw new BillingCalculationError("Persentase tidak boleh melebihi 100%.");
  }
  return Math.round((total * pct) / 100);
}

/**
 * Builds and validates a quotation payment schedule (full, dp, or milestone).
 * Guarantees total percentages <= 100% and total amounts <= totalIdr.
 */
export function buildPaymentSchedule({
  totalIdr,
  paymentScheme = "dp",
  dpPercentage = 30,
  paymentTerms = [],
}) {
  const total = Math.round(assertNonNegativeFinite(totalIdr, "Total quotation"));

  if (paymentScheme === "full") {
    return {
      paymentScheme: "full",
      dpPercentage: 100,
      paymentTerms: [
        {
          label: "Pembayaran Penuh (100%)",
          percentage: 100,
          amountIdr: total,
          dueDescription: "Sebelum pengerjaan dimulai / sesuai kesepakatan",
        },
      ],
    };
  }

  if (paymentScheme === "dp") {
    const dpPct = Math.round(
      assertNonNegativeFinite(dpPercentage, "Persentase DP"),
    );
    if (dpPct > 100) {
      throw new BillingCalculationError(
        "Persentase DP tidak boleh melebihi 100%.",
      );
    }

    const dpAmount = calculatePercentageAmount(total, dpPct);
    const remainingPct = Math.max(0, 100 - dpPct);
    const remainingAmount = Math.max(0, total - dpAmount);

    const terms = [
      {
        label: `Down Payment (DP ${dpPct}%)`,
        percentage: dpPct,
        amountIdr: dpAmount,
        dueDescription: "Saat penawaran disetujui / sebelum kickoff",
      },
    ];

    if (remainingPct > 0) {
      terms.push({
        label: `Pelunasan (${remainingPct}%)`,
        percentage: remainingPct,
        amountIdr: remainingAmount,
        dueDescription: "Sebelum serah terima / peluncuran",
      });
    }

    return {
      paymentScheme: "dp",
      dpPercentage: dpPct,
      paymentTerms: terms,
    };
  }

  if (paymentScheme === "milestone") {
    if (!Array.isArray(paymentTerms) || paymentTerms.length === 0) {
      throw new BillingCalculationError(
        "Skema termin membutuhkan minimal 1 tahapan pembayaran.",
      );
    }

    let totalPct = 0;
    let totalAmt = 0;

    const normalizedTerms = paymentTerms.map((term, index) => {
      const pct = assertNonNegativeFinite(
        term.percentage,
        `Persentase termin #${index + 1}`,
      );
      if (pct <= 0 || pct > 100) {
        throw new BillingCalculationError(
          `Persentase termin #${index + 1} harus di antara 1% hingga 100%.`,
        );
      }

      const amountIdr =
        term.amountIdr !== undefined && term.amountIdr !== null
          ? Math.round(
              assertNonNegativeFinite(
                term.amountIdr,
                `Nominal termin #${index + 1}`,
              ),
            )
          : calculatePercentageAmount(total, pct);

      totalPct += pct;
      totalAmt += amountIdr;

      return {
        label: String(term.label || `Termin ${index + 1}`).trim(),
        percentage: pct,
        amountIdr,
        dueDescription: term.dueDescription || null,
      };
    });

    if (totalPct > 100.001) {
      throw new BillingCalculationError(
        "Total persentase seluruh termin tidak boleh melebihi 100%.",
      );
    }

    if (totalAmt > total) {
      throw new BillingCalculationError(
        "Total nominal seluruh termin tidak boleh melebihi total proyek.",
      );
    }

    return {
      paymentScheme: "milestone",
      dpPercentage: Math.round(normalizedTerms[0]?.percentage || 0),
      paymentTerms: normalizedTerms,
    };
  }

  throw new BillingCalculationError("Skema pembayaran tidak valid.");
}

export function isQuotationExpired(quotation, now = new Date()) {
  if (!quotation) return true;
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();

  if (quotation.valid_until) {
    const validUntilMs = new Date(quotation.valid_until).getTime();
    if (Number.isFinite(validUntilMs) && validUntilMs < nowMs) return true;
  }

  if (quotation.public_token_expires_at) {
    const tokenExpMs = new Date(quotation.public_token_expires_at).getTime();
    if (Number.isFinite(tokenExpMs) && tokenExpMs < nowMs) return true;
  }

  return false;
}

/**
 * Pure state-transition verifier mirroring public.respond_to_quotation RPC.
 */
export function evaluateQuotationResponse({
  quotation,
  decision,
  now = new Date(),
}) {
  if (!quotation) {
    return { ok: false, code: "NOT_FOUND", status: null };
  }
  if (decision !== "approve" && decision !== "reject") {
    return { ok: false, code: "INVALID_DECISION", status: quotation.status };
  }
  if (["approved", "rejected", "converted"].includes(quotation.status)) {
    return { ok: false, code: "ALREADY_DECIDED", status: quotation.status };
  }
  if (!["sent", "viewed"].includes(quotation.status)) {
    return { ok: false, code: "INVALID_STATUS", status: quotation.status };
  }
  if (isQuotationExpired(quotation, now)) {
    return { ok: false, code: "EXPIRED", status: "expired" };
  }
  return {
    ok: true,
    code: decision === "approve" ? "APPROVED" : "REJECTED",
    status: decision === "approve" ? "approved" : "rejected",
  };
}
