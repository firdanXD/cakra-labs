import { calculateRemainingInvoiceAllowance } from "./calculations.js";
import { parseMidtransGrossAmountIdr } from "../midtrans/signature.js";

/**
 * Pure invoice business rules & Midtrans Snap reconciliation helpers.
 * Kept free of "server-only" so Node unit tests can exercise every rule directly.
 */

export function validateQuotationInvoicing({
  quotation,
  existingInvoices = [],
  invoiceType = "full",
  proposedTotalIdr,
}) {
  if (!quotation) {
    return {
      ok: false,
      code: "QUOTATION_NOT_FOUND",
      message: "Quotation tidak ditemukan.",
    };
  }

  if (!["approved", "converted"].includes(quotation.status)) {
    return {
      ok: false,
      code: "QUOTATION_NOT_APPROVED",
      message: "Invoice hanya dapat dibuat dari quotation yang sudah disetujui.",
    };
  }

  const amount = Math.round(Number(proposedTotalIdr));
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      code: "INVALID_AMOUNT",
      message: "Nominal invoice harus lebih besar dari Rp0.",
    };
  }

  const activeInvoices = existingInvoices.filter(
    (inv) => !["cancelled", "expired"].includes(inv.status),
  );

  const hasFullInvoice = activeInvoices.some((inv) => inv.invoice_type === "full");
  if (hasFullInvoice) {
    return {
      ok: false,
      code: "DUPLICATE_INVOICE",
      message:
        "Quotation ini sudah memiliki invoice pembayaran penuh (full payment) yang aktif.",
    };
  }

  if (invoiceType === "full" && activeInvoices.length > 0) {
    return {
      ok: false,
      code: "DUPLICATE_INVOICE",
      message:
        "Tidak dapat membuat invoice Full Payment karena quotation sudah memiliki invoice DP/termin aktif.",
    };
  }

  const invoicedTotalIdr = activeInvoices.reduce(
    (sum, inv) => sum + Math.round(Number(inv.total_idr || 0)),
    0,
  );
  const quotationTotalIdr = Math.round(Number(quotation.total_idr || 0));
  const remainingAllowanceIdr = calculateRemainingInvoiceAllowance(
    quotationTotalIdr,
    invoicedTotalIdr,
  );

  if (amount > remainingAllowanceIdr) {
    return {
      ok: false,
      code: "EXCEEDS_QUOTATION_TOTAL",
      remainingAllowanceIdr,
      message: `Nominal invoice melebihi sisa nilai quotation yang belum ditagihkan (maksimal Rp${remainingAllowanceIdr.toLocaleString("id-ID")}).`,
    };
  }

  return {
    ok: true,
    code: "ALLOWED",
    invoicedTotalIdr,
    remainingAllowanceIdr,
    remainingAfterIdr: remainingAllowanceIdr - amount,
  };
}

export function isInvoicePayable(invoice) {
  if (!invoice) {
    return { payable: false, code: "NOT_FOUND", message: "Invoice tidak ditemukan." };
  }

  const payableStatuses = ["sent", "unpaid", "pending", "partially_paid", "overdue"];
  if (invoice.status === "paid") {
    return { payable: false, code: "ALREADY_PAID", message: "Invoice ini sudah lunas." };
  }
  if (invoice.status === "cancelled") {
    return { payable: false, code: "CANCELLED", message: "Invoice ini telah dibatalkan." };
  }
  if (invoice.status === "expired") {
    return { payable: false, code: "EXPIRED", message: "Invoice ini telah kedaluwarsa." };
  }
  if (!payableStatuses.includes(invoice.status)) {
    return {
      payable: false,
      code: "INVALID_STATUS",
      message: "Invoice belum siap dibayar pada status saat ini.",
    };
  }

  const totalIdr = Math.round(Number(invoice.total_idr || 0));
  const paidIdr = Math.round(Number(invoice.paid_idr || 0));
  const remainingIdr =
    invoice.remaining_idr !== undefined
      ? Math.round(Number(invoice.remaining_idr))
      : Math.max(0, totalIdr - paidIdr);

  if (remainingIdr <= 0) {
    return {
      payable: false,
      code: "ALREADY_PAID",
      message: "Tidak ada sisa tagihan yang perlu dibayar.",
    };
  }

  return { payable: true, remainingIdr };
}

export function isMidtransStatusPaid(transactionStatus, fraudStatus) {
  if (transactionStatus === "settlement") return true;
  if (transactionStatus === "capture") {
    return !fraudStatus || fraudStatus === "accept";
  }
  return false;
}

/**
 * Checks whether an invoice's public access token has expired.
 * Fails closed on invalid date strings.
 */
export function isPublicInvoiceTokenExpired(invoice, now = new Date()) {
  const expiresAt = invoice?.public_token_expires_at;
  if (!expiresAt) return false;
  const expiresMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return true;
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  return expiresMs <= nowMs;
}

/**
 * Centralized public invoice access guard used by invoice-service.js.
 */
export function validatePublicInvoiceAccess(invoice, now = new Date()) {
  if (!invoice || invoice.status === "draft") {
    return { ok: false, reason: "not_found" };
  }
  if (isPublicInvoiceTokenExpired(invoice, now)) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, reason: "valid" };
}

/**
 * Deterministic payment reconciliation matching public.process_midtrans_webhook RPC.
 */
export function reconcilePaymentTransition({
  currentTxStatus = "created",
  currentFraudStatus = null,
  currentRefundedIdr = 0,
  incomingStatus,
  incomingFraudStatus = null,
  incomingRefundAmountIdr = null,
  expectedAmountIdr,
  incomingGrossAmount,
  invoiceTotalIdr,
  invoiceStatus = "sent",
  dueDate = null,
  now = new Date(),
  otherSettledSumIdr = 0,
}) {
  const parsedAmount = parseMidtransGrossAmountIdr(incomingGrossAmount);
  if (parsedAmount === null || parsedAmount !== Math.round(Number(expectedAmountIdr))) {
    return {
      ok: false,
      code: "AMOUNT_MISMATCH",
      message: "Nominal webhook tidak sesuai dengan transaksi database.",
    };
  }

  const existingRefunded = Math.max(0, Math.round(Number(currentRefundedIdr || 0)));
  const currentPaid = isMidtransStatusPaid(currentTxStatus, currentFraudStatus);
  const incomingPaid = isMidtransStatusPaid(incomingStatus, incomingFraudStatus);
  const basePaid = Math.round(Number(otherSettledSumIdr || 0));
  const totalIdr = Math.round(Number(invoiceTotalIdr || 0));
  const currentNetTxContribution =
    currentPaid || currentTxStatus === "partial_refund"
      ? Math.max(0, parsedAmount - existingRefunded)
      : 0;

  const ignoreDowngrade = () => ({
    ok: true,
    code: "DOWNGRADE_IGNORED",
    newTxStatus: currentTxStatus,
    newRefundedIdr: existingRefunded,
    newPaidIdr: basePaid + currentNetTxContribution,
    newRemainingIdr: Math.max(0, totalIdr - (basePaid + currentNetTxContribution)),
    newInvoiceStatus: invoiceStatus,
  });

  // Terminal refund protection
  if (currentTxStatus === "refund") {
    return ignoreDowngrade();
  }

  // Partial refund protection against late non-refund webhooks
  if (
    currentTxStatus === "partial_refund" &&
    !["partial_refund", "refund"].includes(incomingStatus)
  ) {
    return ignoreDowngrade();
  }

  // Anti-downgrade for finalized paid/settled/captured/terminal failed states
  if (
    (currentPaid &&
      !incomingPaid &&
      !["refund", "partial_refund"].includes(incomingStatus)) ||
    (currentTxStatus === "settlement" && incomingStatus === "capture") ||
    (currentTxStatus === "capture" && incomingStatus === "pending") ||
    (["deny", "cancel", "expire", "failure"].includes(currentTxStatus) &&
      incomingStatus === "pending")
  ) {
    return ignoreDowngrade();
  }

  let newRefundedIdr = existingRefunded;
  let newTxStatus = incomingStatus;

  if (incomingStatus === "partial_refund") {
    const refAmount =
      incomingRefundAmountIdr === null || incomingRefundAmountIdr === undefined
        ? NaN
        : Number(incomingRefundAmountIdr);
    if (!Number.isSafeInteger(refAmount) || refAmount <= 0 || refAmount > parsedAmount) {
      return {
        ok: false,
        code: "INVALID_REFUND_AMOUNT",
        message: "Nominal partial refund tidak valid atau tidak tersedia dari Midtrans.",
      };
    }
    if (currentTxStatus === "partial_refund" && refAmount <= existingRefunded) {
      return ignoreDowngrade();
    }
    newRefundedIdr = refAmount;
    newTxStatus = newRefundedIdr >= parsedAmount ? "refund" : "partial_refund";
  } else if (incomingStatus === "refund") {
    if (incomingRefundAmountIdr !== null && incomingRefundAmountIdr !== undefined) {
      const refAmount = Number(incomingRefundAmountIdr);
      if (!Number.isSafeInteger(refAmount) || refAmount <= 0 || refAmount > parsedAmount) {
        return {
          ok: false,
          code: "INVALID_REFUND_AMOUNT",
          message: "Nominal refund tidak valid.",
        };
      }
    }
    newRefundedIdr = parsedAmount;
    newTxStatus = "refund";
  }

  const txNetContribution =
    incomingPaid || newTxStatus === "partial_refund"
      ? Math.max(0, parsedAmount - newRefundedIdr)
      : 0;
  const newPaidIdr = basePaid + txNetContribution;
  const newRemainingIdr = Math.max(0, totalIdr - newPaidIdr);

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const isPastDue = Boolean(dueDate) && new Date(dueDate).getTime() < nowMs;
  const isInactiveInvoice = ["cancelled", "draft"].includes(invoiceStatus);

  let newInvoiceStatus = invoiceStatus;
  if (isInactiveInvoice) {
    newInvoiceStatus = invoiceStatus;
  } else if (newPaidIdr >= totalIdr && totalIdr > 0) {
    newInvoiceStatus = "paid";
  } else if (newPaidIdr > 0) {
    newInvoiceStatus = "partially_paid";
  } else if (
    invoiceStatus === "paid" &&
    !["refund", "partial_refund"].includes(newTxStatus)
  ) {
    newInvoiceStatus = "paid";
  } else if (
    ["paid", "partially_paid"].includes(invoiceStatus) &&
    ["refund", "partial_refund"].includes(newTxStatus)
  ) {
    newInvoiceStatus = isPastDue ? "overdue" : "unpaid";
  } else if (
    newTxStatus === "pending" &&
    ["sent", "unpaid", "overdue", "pending"].includes(invoiceStatus)
  ) {
    newInvoiceStatus = "pending";
  } else if (
    ["expire", "deny", "cancel", "failure"].includes(newTxStatus) &&
    ["pending", "sent", "unpaid"].includes(invoiceStatus)
  ) {
    newInvoiceStatus = isPastDue ? "overdue" : "unpaid";
  }

  const clearPaidAt =
    ["partially_paid", "unpaid", "overdue"].includes(newInvoiceStatus) &&
    ["refund", "partial_refund"].includes(newTxStatus);

  return {
    ok: true,
    code: isInactiveInvoice && incomingPaid ? "RECONCILIATION_REQUIRED" : "PROCESSED",
    newTxStatus,
    newRefundedIdr,
    newPaidIdr,
    newRemainingIdr,
    newInvoiceStatus,
    clearPaidAt,
  };
}

export const QUOTATION_PAYMENT_STATUSES = [
  "not_invoiced",
  "awaiting_payment",
  "partially_paid",
  "paid",
];

/**
 * Computes net verified IDR contributed by a single payment_transactions row.
 * Matches public.process_midtrans_webhook SQL calculation verbatim:
 * settlement, capture (accept), and partial_refund contribute (gross - refunded).
 */
export function calculateVerifiedTransactionNetPaidIdr(tx) {
  if (!tx) return 0;
  const status = tx.transaction_status;
  const isAcceptedCapture =
    status === "capture" && (!tx.fraud_status || tx.fraud_status === "accept");
  if (
    status !== "settlement" &&
    !isAcceptedCapture &&
    status !== "partial_refund"
  ) {
    return 0;
  }
  const gross = Math.max(0, Math.round(Number(tx.gross_amount_idr || 0)));
  const refunded = Math.max(0, Math.round(Number(tx.refunded_amount_idr || 0)));
  return Math.max(0, gross - refunded);
}

/**
 * Server-side quotation payment progress aggregation across all linked active invoices.
 * - Excludes cancelled & expired invoices from active billing and paid totals.
 * - When `transactions` are supplied, derives verified paid/refund amounts strictly
 *   from Midtrans transaction records (never manual flags).
 * - Reports any settled funds landing on cancelled/expired invoices separately via
 *   `cancelledPaidIdr` so admin can reconcile/refund without distorting quotation status.
 */
export function calculateQuotationPaymentProgress({
  quotation,
  invoices = [],
  transactions,
}) {
  const quotationTotalIdr = Math.max(
    0,
    Math.round(Number(quotation?.total_idr || 0)),
  );
  const safeInvoices = Array.isArray(invoices) ? invoices : [];
  const activeInvoices = safeInvoices.filter(
    (inv) => inv && !["cancelled", "expired"].includes(inv.status),
  );
  const inactiveInvoices = safeInvoices.filter(
    (inv) => inv && ["cancelled", "expired"].includes(inv.status),
  );

  const hasTxList = Array.isArray(transactions);
  const txByInvoice = new Map();
  if (hasTxList) {
    for (const tx of transactions) {
      if (!tx?.invoice_id) continue;
      const list = txByInvoice.get(tx.invoice_id) || [];
      list.push(tx);
      txByInvoice.set(tx.invoice_id, list);
    }
  }

  function getInvoiceFigures(inv) {
    if (!hasTxList) {
      return {
        paid: Math.max(0, Math.round(Number(inv.paid_idr || 0))),
        refunded: 0,
      };
    }
    const txList = txByInvoice.get(inv.id) || [];
    let paid = 0;
    let refunded = 0;
    for (const tx of txList) {
      paid += calculateVerifiedTransactionNetPaidIdr(tx);
      if (["partial_refund", "refund"].includes(tx.transaction_status)) {
        refunded += Math.max(0, Math.round(Number(tx.refunded_amount_idr || 0)));
      }
    }
    return { paid, refunded };
  }

  let activeInvoicedIdr = 0;
  let paidIdr = 0;
  let refundedIdr = 0;
  for (const inv of activeInvoices) {
    activeInvoicedIdr += Math.max(0, Math.round(Number(inv.total_idr || 0)));
    const figs = getInvoiceFigures(inv);
    paidIdr += figs.paid;
    refundedIdr += figs.refunded;
  }

  let cancelledPaidIdr = 0;
  for (const inv of inactiveInvoices) {
    cancelledPaidIdr += getInvoiceFigures(inv).paid;
  }

  const uninvoicedIdr = Math.max(0, quotationTotalIdr - activeInvoicedIdr);
  const unpaidIdr = Math.max(0, quotationTotalIdr - paidIdr);
  const unpaidInvoicedIdr = Math.max(0, activeInvoicedIdr - paidIdr);
  const isFullyPaid = quotationTotalIdr > 0 && paidIdr >= quotationTotalIdr;

  let paymentStatus = "not_invoiced";
  if (isFullyPaid) {
    paymentStatus = "paid";
  } else if (paidIdr > 0) {
    paymentStatus = "partially_paid";
  } else if (activeInvoices.length > 0) {
    paymentStatus = "awaiting_payment";
  }

  let paymentPercentage = 0;
  if (quotationTotalIdr <= 0) {
    paymentPercentage = 0;
  } else if (isFullyPaid) {
    paymentPercentage = 100;
  } else if (paidIdr <= 0) {
    paymentPercentage = 0;
  } else {
    // Never round up to 100% while a positive unpaid balance remains.
    paymentPercentage = Math.min(
      99,
      Math.round((paidIdr / quotationTotalIdr) * 100),
    );
  }

  return {
    quotationTotalIdr,
    activeInvoiceCount: activeInvoices.length,
    cancelledInvoiceCount: inactiveInvoices.length,
    activeInvoicedIdr,
    paidIdr,
    refundedIdr,
    cancelledPaidIdr,
    uninvoicedIdr,
    unpaidIdr,
    unpaidInvoicedIdr,
    paymentPercentage,
    paymentStatus,
    isFullyPaid,
  };
}

export function buildMidtransOrderId(invoiceNumber, suffix = Date.now()) {
  const cleanInv = String(invoiceNumber || "INV").replace(/[^A-Za-z0-9-]/g, "");
  const cleanSuffix = String(suffix).replace(/[^A-Za-z0-9]/g, "");
  return `${cleanInv}-${cleanSuffix}`.slice(0, 50);
}

/**
 * Builds an exact Midtrans Snap API transaction creation payload.
 * Guarantees gross_amount === sum(item_details.price * item_details.quantity).
 */
export function buildMidtransSnapPayload({
  invoice,
  client,
  orderId,
  amountIdr,
  siteUrl,
  expiryDurationHours = 24,
}) {
  const grossAmount = Math.round(Number(amountIdr));
  if (!Number.isSafeInteger(grossAmount) || grossAmount <= 0) {
    throw new Error("Nominal transaksi Midtrans harus berupa bilangan bulat > 0.");
  }

  const label = invoice.milestone_label
    ? `${invoice.invoice_number} - ${invoice.milestone_label}`
    : `${invoice.invoice_number} - ${invoice.project_name}`;
  const itemName = label.slice(0, 50);
  const fullName = String(client?.name || "Pelanggan").trim();
  const [firstName, ...rest] = fullName.split(/\s+/);
  const lastName = rest.join(" ") || undefined;
  const base = String(siteUrl || "http://localhost:3000").replace(/\/+$/, "");

  return {
    transaction_details: {
      order_id: orderId,
      gross_amount: grossAmount,
    },
    item_details: [
      {
        id: String(invoice.invoice_number || "INV").slice(0, 50),
        price: grossAmount,
        quantity: 1,
        name: itemName,
      },
    ],
    customer_details: {
      first_name: firstName.slice(0, 50),
      ...(lastName ? { last_name: lastName.slice(0, 50) } : {}),
      ...(client?.email ? { email: String(client.email).slice(0, 100) } : {}),
      ...(client?.phone ? { phone: String(client.phone).slice(0, 30) } : {}),
    },
    callbacks: {
      finish: `${base}/payment/success?order_id=${encodeURIComponent(orderId)}`,
      unfinish: `${base}/payment/pending?order_id=${encodeURIComponent(orderId)}`,
      error: `${base}/payment/failed?order_id=${encodeURIComponent(orderId)}`,
    },
    expiry: {
      unit: "hours",
      duration: expiryDurationHours,
    },
  };
}
