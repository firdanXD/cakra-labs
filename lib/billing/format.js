/**
 * Pure Indonesian formatting helpers & status metadata maps.
 */

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatIdr(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "Rp0";
  return idrFormatter.format(Math.round(num));
}

export function formatDateId(value) {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return dateFormatter.format(date);
}

export function formatDateTimeId(value) {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${dateTimeFormatter.format(date)} WIB`;
}

export const INQUIRY_STATUS_META = {
  new: { label: "Baru", tone: "info" },
  reviewing: { label: "Ditinjau", tone: "warning" },
  quotation_draft: { label: "Draft Quotation", tone: "neutral" },
  quotation_sent: { label: "Quotation Terkirim", tone: "info" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "danger" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};

export const QUOTATION_STATUS_META = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Terkirim", tone: "info" },
  viewed: { label: "Dilihat", tone: "info" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "danger" },
  expired: { label: "Kedaluwarsa", tone: "warning" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  converted: { label: "Dikonversi ke Invoice", tone: "success" },
};

export const QUOTATION_PAYMENT_STATUS_META = {
  not_invoiced: { label: "Belum Ditagihkan", tone: "neutral" },
  awaiting_payment: { label: "Menunggu Pembayaran", tone: "warning" },
  partially_paid: { label: "Dibayar Sebagian", tone: "info" },
  paid: { label: "Lunas", tone: "success" },
};

export const INVOICE_STATUS_META = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Terkirim", tone: "info" },
  unpaid: { label: "Belum Dibayar", tone: "warning" },
  pending: { label: "Menunggu Pembayaran", tone: "info" },
  partially_paid: { label: "Dibayar Sebagian", tone: "info" },
  paid: { label: "Lunas", tone: "success" },
  overdue: { label: "Jatuh Tempo", tone: "danger" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  expired: { label: "Kedaluwarsa", tone: "danger" },
};

export const PAYMENT_STATUS_META = {
  created: { label: "Dibuat", tone: "neutral" },
  pending: { label: "Menunggu Pembayaran", tone: "warning" },
  settlement: { label: "Berhasil", tone: "success" },
  capture: { label: "Terverifikasi", tone: "success" },
  deny: { label: "Ditolak", tone: "danger" },
  cancel: { label: "Dibatalkan", tone: "neutral" },
  expire: { label: "Kedaluwarsa", tone: "danger" },
  refund: { label: "Refund", tone: "warning" },
  partial_refund: { label: "Refund Sebagian", tone: "warning" },
  failure: { label: "Gagal", tone: "danger" },
};

export const INVOICE_TYPE_LABEL = {
  full: "Pembayaran Penuh",
  dp: "Down Payment (DP)",
  milestone: "Termin",
  final: "Pelunasan",
};

const PAYMENT_TYPE_LABEL = {
  bank_transfer: "Bank Transfer",
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  credit_card: "Kartu Kredit",
  echannel: "Mandiri Bill",
  cstore: "Gerai Retail",
};

export function formatPaymentType(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return "-";
  if (PAYMENT_TYPE_LABEL[key]) return PAYMENT_TYPE_LABEL[key];
  return key
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const EVENT_META = {
  created: { label: "Draft Dibuat", tone: "neutral" },
  "quotation.created": { label: "Draft Dibuat", tone: "neutral" },
  "invoice.created": { label: "Draft Dibuat", tone: "neutral" },
  "client.created": { label: "Pelanggan Ditambahkan", tone: "neutral" },
  "inquiry.created": { label: "Inquiry Masuk", tone: "info" },
  updated: { label: "Data Diperbarui", tone: "info" },
  "quotation.updated": { label: "Data Diperbarui", tone: "info" },
  "invoice.updated": { label: "Data Diperbarui", tone: "info" },
  "client.updated": { label: "Data Diperbarui", tone: "info" },
  "business_settings.updated": { label: "Pengaturan Diperbarui", tone: "info" },
  "settings.updated": { label: "Pengaturan Diperbarui", tone: "info" },
  sent: { label: "Dokumen Diterbitkan", tone: "info" },
  "quotation.sent": { label: "Quotation Diterbitkan", tone: "info" },
  "invoice.sent": { label: "Invoice Diterbitkan", tone: "info" },
  viewed: { label: "Dibuka oleh Pelanggan", tone: "info" },
  "quotation.viewed": { label: "Dibuka oleh Pelanggan", tone: "info" },
  "invoice.viewed": { label: "Dibuka oleh Pelanggan", tone: "info" },
  approved: { label: "Quotation Disetujui", tone: "success" },
  "quotation.approved": { label: "Quotation Disetujui", tone: "success" },
  rejected: { label: "Quotation Ditolak", tone: "danger" },
  "quotation.rejected": { label: "Quotation Ditolak", tone: "danger" },
  cancelled: { label: "Dokumen Dibatalkan", tone: "danger" },
  "quotation.cancelled": { label: "Quotation Dibatalkan", tone: "danger" },
  "invoice.cancelled": { label: "Invoice Dibatalkan", tone: "danger" },
  duplicated: { label: "Quotation Diduplikasi", tone: "neutral" },
  "quotation.duplicated": { label: "Quotation Diduplikasi", tone: "neutral" },
  invoice_created: { label: "Invoice Dibuat dari Quotation", tone: "info" },
  "quotation.converted_to_invoice": {
    label: "Invoice Dibuat dari Quotation",
    tone: "info",
  },
  payment_initiated: { label: "Sesi Midtrans Dibuat", tone: "info" },
  "payment.initiated": { label: "Sesi Midtrans Dibuat", tone: "info" },
  payment_settlement: { label: "Pembayaran Terverifikasi", tone: "success" },
  "payment.settlement": { label: "Pembayaran Terverifikasi", tone: "success" },
  payment_capture: { label: "Pembayaran Terverifikasi", tone: "success" },
  "payment.capture": { label: "Pembayaran Terverifikasi", tone: "success" },
  payment_pending: { label: "Menunggu Pembayaran", tone: "warning" },
  "payment.pending": { label: "Menunggu Pembayaran", tone: "warning" },
  payment_expire: { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  "payment.expire": { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  payment_cancel: { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  "payment.cancel": { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  payment_deny: { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  "payment.deny": { label: "Pembayaran Gagal / Kedaluwarsa", tone: "danger" },
  payment_refund: { label: "Refund Tercatat", tone: "warning" },
  "payment.refund": { label: "Refund Tercatat", tone: "warning" },
  payment_partial_refund: { label: "Refund Tercatat", tone: "warning" },
  "payment.partial_refund": { label: "Refund Tercatat", tone: "warning" },
  "transaction.reconciled_via_midtrans": {
    label: "Rekonsiliasi Midtrans",
    tone: "success",
  },
  "service_category.created": {
    label: "Kategori Layanan Diperbarui",
    tone: "info",
  },
  "service_category.updated": {
    label: "Kategori Layanan Diperbarui",
    tone: "info",
  },
};

export function formatEventMeta(eventType) {
  const key = String(eventType || "").trim().toLowerCase();
  if (!key) return { label: "Aktivitas", tone: "neutral" };
  if (EVENT_META[key]) return EVENT_META[key];
  const label = key
    .split(/[._\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return { label, tone: "neutral" };
}
