import { notFound } from "next/navigation";
import MidtransPayButton from "@/components/billing/MidtransPayButton";
import PrintDocumentButton from "@/components/billing/PrintDocumentButton";
import {
  INVOICE_STATUS_META,
  INVOICE_TYPE_LABEL,
  PAYMENT_STATUS_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
  formatPaymentType,
} from "@/lib/billing/format";
import { isInvoicePayable } from "@/lib/billing/invoice-logic";
import { loadPublicInvoiceByToken } from "@/lib/billing/invoice-service";
import { getMidtransClientKey, isMidtransConfigured } from "@/lib/env";
import { getMidtransSnapScriptUrl } from "@/lib/midtrans/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Invoice Tagihan | Cakra Labs",
  robots: { index: false, follow: false },
};

export default async function PublicInvoicePage({ params }) {
  const { token } = await params;
  const result = await loadPublicInvoiceByToken(token, { markViewed: true });

  if (result.status === "unconfigured") {
    return (
      <div className="doc-paper">
        <div className="doc-body">
          <h1 className="doc-project-title">Layanan Belum Tersedia</h1>
          <p className="doc-copy">
            Database belum terkonfigurasi pada environment ini.
          </p>
        </div>
      </div>
    );
  }

  if (result.status === "error") {
    return (
      <div className="doc-paper">
        <div className="doc-body">
          <h1 className="doc-project-title">Terjadi Gangguan</h1>
          <p className="doc-copy">
            Maaf, data invoice tidak dapat dimuat saat ini. Silakan coba lagi
            beberapa saat lagi.
          </p>
        </div>
      </div>
    );
  }

  if (result.status === "expired") {
    return (
      <div className="doc-paper">
        <div className="doc-body">
          <h1 className="doc-project-title">Tautan Invoice Kedaluwarsa</h1>
          <p className="doc-copy">
            Tautan akses invoice ini sudah tidak berlaku. Demi keamanan, detail
            tagihan tidak ditampilkan. Silakan hubungi tim Cakra Labs untuk
            meminta tautan terbaru.
          </p>
        </div>
      </div>
    );
  }

  if (result.status === "not_found" || !result.data) {
    notFound();
  }

  const { invoice, items, client, quotationNumber, payments, businessSettings } =
    result.data;
  const statusMeta = INVOICE_STATUS_META[invoice.status] || {
    label: invoice.status,
    tone: "neutral",
  };
  const companyName = businessSettings?.company_name || "Cakra Labs";
  const payable = isInvoicePayable(invoice);
  const midtransReady = isMidtransConfigured();

  return (
    <>
      <div className="doc-actions no-print">
        <div className="doc-toolbar">
          <div className="doc-toolbar-group">
            <a href={`/api/invoices/${token}/pdf`} className="doc-btn doc-btn--primary">
              Unduh PDF (A4)
            </a>
            <PrintDocumentButton label="Cetak" />
          </div>
          <span className={`status-badge status-badge--${statusMeta.tone}`}>
            {statusMeta.label}
          </span>
        </div>

        {invoice.status === "paid" && (
          <div className="doc-alert doc-alert--success" role="status">
            <strong>Invoice Lunas.</strong> Pembayaran telah terverifikasi pada{" "}
            {formatDateTimeId(invoice.paid_at)}. Terima kasih!
          </div>
        )}

        {invoice.status === "cancelled" && (
          <div className="doc-alert doc-alert--warning" role="status">
            <strong>Invoice Dibatalkan.</strong> Dokumen tagihan ini tidak lagi berlaku.
          </div>
        )}

        {payable.payable && (
          <div className="doc-respond-card">
            <h3>Pembayaran Online Aman (Midtrans)</h3>
            <p>
              Sisa tagihan sebesar{" "}
              <strong style={{ fontFamily: "var(--mono)" }}>
                {formatIdr(payable.remainingIdr)}
              </strong>{" "}
              dapat dibayar menggunakan metode pembayaran Midtrans (QRIS, GoPay,
              Virtual Account, dan lainnya sesuai aktivasi akun). Status Lunas
              ditetapkan otomatis setelah notifikasi Midtrans terverifikasi.
            </p>
            <MidtransPayButton
              token={token}
              remainingIdr={payable.remainingIdr}
              midtransConfigured={midtransReady}
              midtransClientKey={midtransReady ? getMidtransClientKey() : ""}
              snapScriptUrl={midtransReady ? getMidtransSnapScriptUrl() : ""}
            />
          </div>
        )}
      </div>

      <article className="doc-paper">
        <header className="doc-banner">
          <div className="doc-brand">
            <span className="doc-brand-mark">
              <img src="/mark.png" width="26" height="26" alt="" />
            </span>
            <div>
              <strong>{companyName}</strong>
              <span>
                {businessSettings?.company_tagline ||
                  "Jasa pembuatan website dan aplikasi untuk bisnis"}
              </span>
            </div>
          </div>
          <div className="doc-meta">
            <span className="doc-eyebrow">Invoice Tagihan</span>
            <span className="doc-number">{invoice.invoice_number}</span>
            <span className={`status-badge status-badge--${statusMeta.tone}`}>
              {statusMeta.label}
            </span>
          </div>
        </header>

        <div className="doc-body">
          <section className="doc-parties">
            <div className="doc-party-card">
              <h2>Dari</h2>
              <p>
                <strong>{companyName}</strong>
                {businessSettings?.company_address && <><br />{businessSettings.company_address}</>}
                {businessSettings?.company_email && <><br />{businessSettings.company_email}</>}
                {businessSettings?.company_whatsapp && <><br />WhatsApp: {businessSettings.company_whatsapp}</>}
                {businessSettings?.tax_id && <><br />NPWP: {businessSettings.tax_id}</>}
              </p>
            </div>

            <div className="doc-party-card">
              <h2>Tagihan Kepada</h2>
              <p>
                <strong>{client?.name || "-"}</strong>
                {client?.company_name && <><br />{client.company_name}</>}
                {client?.address && <><br />{client.address}</>}
                {client?.email && <><br />{client.email}</>}
                {client?.phone && <><br />{client.phone}</>}
              </p>
            </div>
          </section>

          <section className="doc-facts">
            <div>
              <span>Tanggal Terbit</span>
              <strong>{formatDateId(invoice.issued_at || invoice.invoice_date)}</strong>
            </div>
            <div>
              <span>Jatuh Tempo</span>
              <strong>{invoice.due_date ? formatDateId(invoice.due_date) : "-"}</strong>
            </div>
            <div>
              <span>Jenis Tagihan</span>
              <strong>{invoice.milestone_label || INVOICE_TYPE_LABEL[invoice.invoice_type] || invoice.invoice_type}</strong>
            </div>
            <div>
              <span>Ref. Quotation</span>
              <strong style={{ fontFamily: "var(--mono)" }}>{quotationNumber || "-"}</strong>
            </div>
          </section>

          <section className="doc-section">
            <h2>Proyek</h2>
            <h1 className="doc-project-title">{invoice.project_name}</h1>
            {invoice.description && <p className="doc-copy">{invoice.description}</p>}
          </section>

          <section className="doc-section">
            <h2>Rincian Tagihan</h2>
            <div className="doc-table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>No</th>
                    <th>Item</th>
                    <th className="is-num">Qty</th>
                    <th className="is-num">Harga Satuan</th>
                    <th className="is-num">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={`${item.sort_order}-${idx}`}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{item.item_name}</strong>
                        {item.description && <div className="doc-item-desc">{item.description}</div>}
                      </td>
                      <td className="is-num">{item.quantity} {item.unit}</td>
                      <td className="is-num">{formatIdr(item.unit_price_idr)}</td>
                      <td className="is-num"><strong>{formatIdr(item.line_total_idr)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="doc-summary">
              <div className="doc-summary-row">
                <span>Subtotal</span>
                <span>{formatIdr(invoice.subtotal_idr)}</span>
              </div>
              {Number(invoice.discount_idr || 0) > 0 && (
                <div className="doc-summary-row">
                  <span>Diskon</span>
                  <span>- {formatIdr(invoice.discount_idr)}</span>
                </div>
              )}
              {invoice.tax_enabled && Number(invoice.tax_idr || 0) > 0 && (
                <div className="doc-summary-row">
                  <span>Pajak ({invoice.tax_rate}%)</span>
                  <span>{formatIdr(invoice.tax_idr)}</span>
                </div>
              )}
              <div className="doc-summary-row">
                <span>Total Invoice</span>
                <span>{formatIdr(invoice.total_idr)}</span>
              </div>
              <div className="doc-summary-row">
                <span>Sudah Dibayar</span>
                <span>{formatIdr(invoice.paid_idr)}</span>
              </div>
              <div
                className={
                  Number(invoice.remaining_idr || 0) <= 0 && Number(invoice.paid_idr || 0) > 0
                    ? "doc-summary-row doc-summary-row--paid"
                    : "doc-summary-row doc-summary-row--total"
                }
              >
                <span>
                  {Number(invoice.remaining_idr || 0) <= 0 && Number(invoice.paid_idr || 0) > 0
                    ? "Lunas — Sisa Tagihan"
                    : "Sisa Tagihan"}
                </span>
                <span>{formatIdr(invoice.remaining_idr)}</span>
              </div>
            </div>
          </section>

          {payments.length > 0 && (
            <section className="doc-section">
              <h2>Riwayat Pembayaran</h2>
              <ul className="doc-terms-list">
                {payments.map((p, idx) => (
                  <li key={`${p.order_id}-${idx}`}>
                    <div>
                      <strong style={{ fontFamily: "var(--mono)" }}>{p.order_id}</strong>{" "}
                      ({formatPaymentType(p.payment_type)})
                      <div className="doc-item-desc">
                        {PAYMENT_STATUS_META[p.transaction_status]?.label || p.transaction_status} ·{" "}
                        {formatDateTimeId(p.settlement_time || p.created_at)}
                      </div>
                    </div>
                    <span className="is-amount">{formatIdr(p.gross_amount_idr)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {businessSettings?.payment_instructions && (
            <section className="doc-section">
              <h2>Informasi Pembayaran</h2>
              <div className="doc-terms-box">{businessSettings.payment_instructions}</div>
            </section>
          )}

          {invoice.terms_and_conditions && (
            <section className="doc-section">
              <h2>Syarat &amp; Ketentuan</h2>
              <div className="doc-terms-box">{invoice.terms_and_conditions}</div>
            </section>
          )}

          <footer className="doc-footer-note">
            <span>{companyName} · {invoice.invoice_number}</span>
            <span>Invoice resmi — dibuat melalui sistem Cakra Labs</span>
          </footer>
        </div>
      </article>
    </>
  );
}
