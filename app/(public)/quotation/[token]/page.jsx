import { notFound } from "next/navigation";
import QuotationPublicActions from "@/components/billing/QuotationPublicActions";
import {
  QUOTATION_PAYMENT_STATUS_META,
  QUOTATION_STATUS_META,
  formatDateId,
  formatIdr,
} from "@/lib/billing/format";
import { loadPublicQuotationByToken } from "@/lib/billing/quotation-service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Penawaran Harga (Quotation) | Cakra Labs",
  robots: { index: false, follow: false },
};

export default async function PublicQuotationPage({ params }) {
  const { token } = await params;
  const result = await loadPublicQuotationByToken(token, { markViewed: true });

  if (result.status === "unconfigured") {
    return (
      <div className="doc-paper">
        <div className="doc-body">
          <h1 className="doc-project-title">Layanan Belum Tersedia</h1>
          <p className="doc-copy">
            Database belum terkonfigurasi pada environment ini. Silakan hubungi
            tim Cakra Labs untuk informasi penawaran harga.
          </p>
        </div>
      </div>
    );
  }

  if (result.status === "not_found" || !result.data) {
    notFound();
  }

  const { quotation, items, client, businessSettings, paymentProgress } =
    result.data;
  const statusMeta = QUOTATION_STATUS_META[quotation.status] || {
    label: quotation.status,
    tone: "neutral",
  };
  const paymentMeta = paymentProgress
    ? QUOTATION_PAYMENT_STATUS_META[paymentProgress.paymentStatus] || null
    : null;
  const companyName = businessSettings?.company_name || "Cakra Labs";
  const paymentTerms = Array.isArray(quotation.payment_terms)
    ? quotation.payment_terms
    : [];

  return (
    <>
      <QuotationPublicActions token={token} quotation={quotation} />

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
            <span className="doc-eyebrow">Penawaran Harga (Quotation)</span>
            <span className="doc-number">{quotation.quotation_number}</span>
            <span className={`status-badge status-badge--${statusMeta.tone}`}>
              {statusMeta.label}
            </span>
            {paymentMeta && paymentProgress?.activeInvoiceCount > 0 && (
              <span
                className={`status-badge status-badge--${paymentMeta.tone}`}
                style={{ marginTop: 4 }}
              >
                Pembayaran: {paymentMeta.label}
              </span>
            )}
          </div>
        </header>

        <div className="doc-body">
          {paymentProgress && paymentProgress.activeInvoiceCount > 0 && (
            <section
              className={`doc-alert ${
                paymentProgress.isFullyPaid
                  ? "doc-alert--success"
                  : "doc-alert--info"
              }`}
              style={{ marginBottom: 20 }}
              role="status"
            >
              <strong>
                Status Pembayaran: {paymentMeta?.label || paymentProgress.paymentStatus} (
                {paymentProgress.paymentPercentage}%)
              </strong>{" "}
              — Diterima {formatIdr(paymentProgress.paidIdr)} dari total{" "}
              {formatIdr(paymentProgress.quotationTotalIdr)}
              {paymentProgress.unpaidIdr > 0
                ? `, sisa belum dibayar ${formatIdr(paymentProgress.unpaidIdr)}.`
                : ". Seluruh tagihan telah lunas."}
            </section>
          )}
          <section className="doc-parties" aria-label="Pihak terkait">
            <div className="doc-party-card">
              <h2>Dari</h2>
              <p>
                <strong>{companyName}</strong>
                {businessSettings?.company_address && (
                  <>
                    <br />
                    {businessSettings.company_address}
                  </>
                )}
                {businessSettings?.company_email && (
                  <>
                    <br />
                    {businessSettings.company_email}
                  </>
                )}
                {businessSettings?.company_whatsapp && (
                  <>
                    <br />
                    WhatsApp: {businessSettings.company_whatsapp}
                  </>
                )}
                {businessSettings?.tax_id && (
                  <>
                    <br />
                    NPWP: {businessSettings.tax_id}
                  </>
                )}
              </p>
            </div>

            <div className="doc-party-card">
              <h2>Ditujukan Kepada</h2>
              <p>
                <strong>{client?.name || "-"}</strong>
                {client?.company_name && (
                  <>
                    <br />
                    {client.company_name}
                  </>
                )}
                {client?.address && (
                  <>
                    <br />
                    {client.address}
                  </>
                )}
                {client?.email && (
                  <>
                    <br />
                    {client.email}
                  </>
                )}
                {client?.phone && (
                  <>
                    <br />
                    {client.phone}
                  </>
                )}
              </p>
            </div>
          </section>

          <section className="doc-facts" aria-label="Ringkasan tanggal">
            <div>
              <span>Tanggal Quotation</span>
              <strong>
                {formatDateId(quotation.quotation_date || quotation.created_at)}
              </strong>
            </div>
            <div>
              <span>Berlaku Hingga</span>
              <strong>
                {quotation.valid_until
                  ? formatDateId(quotation.valid_until)
                  : "-"}
              </strong>
            </div>
            <div>
              <span>Estimasi Pengerjaan</span>
              <strong>{quotation.estimated_duration || "Sesuai kesepakatan"}</strong>
            </div>
            <div>
              <span>Mata Uang</span>
              <strong>{quotation.currency || "IDR"}</strong>
            </div>
          </section>

          <section className="doc-section">
            <h2>Informasi Proyek</h2>
            <h1 className="doc-project-title">{quotation.project_name}</h1>
            {quotation.service_type && (
              <p style={{ color: "var(--label)", fontSize: 14, marginTop: 4 }}>
                Kategori layanan: {quotation.service_type}
              </p>
            )}
            {quotation.scope_description && (
              <p className="doc-copy">{quotation.scope_description}</p>
            )}
          </section>

          <section className="doc-section">
            <h2>Rincian Pekerjaan</h2>
            <div className="doc-table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>No</th>
                    <th>Item Pekerjaan</th>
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
                        {item.description && (
                          <div className="doc-item-desc">{item.description}</div>
                        )}
                      </td>
                      <td className="is-num">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="is-num">{formatIdr(item.unit_price_idr)}</td>
                      <td className="is-num">
                        <strong>{formatIdr(item.line_total_idr)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="doc-summary">
              <div className="doc-summary-row">
                <span>Subtotal</span>
                <span>{formatIdr(quotation.subtotal_idr)}</span>
              </div>
              {Number(quotation.discount_idr || 0) > 0 && (
                <div className="doc-summary-row">
                  <span>Diskon</span>
                  <span>- {formatIdr(quotation.discount_idr)}</span>
                </div>
              )}
              {quotation.tax_enabled && Number(quotation.tax_idr || 0) > 0 && (
                <div className="doc-summary-row">
                  <span>Pajak ({quotation.tax_rate}%)</span>
                  <span>{formatIdr(quotation.tax_idr)}</span>
                </div>
              )}
              <div className="doc-summary-row doc-summary-row--total">
                <span>Total Quotation</span>
                <span>{formatIdr(quotation.total_idr)}</span>
              </div>
            </div>
          </section>

          {paymentTerms.length > 0 && (
            <section className="doc-section">
              <h2>Skema Pembayaran</h2>
              <ul className="doc-terms-list">
                {paymentTerms.map((term, idx) => (
                  <li key={idx}>
                    <div>
                      <strong>{term.label}</strong>
                      {term.dueDescription && (
                        <div className="doc-item-desc">{term.dueDescription}</div>
                      )}
                    </div>
                    <span className="is-amount">
                      {formatIdr(term.amountIdr)} ({term.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {quotation.customer_notes && (
            <section className="doc-section">
              <h2>Catatan</h2>
              <p className="doc-copy">{quotation.customer_notes}</p>
            </section>
          )}

          {quotation.terms_and_conditions && (
            <section className="doc-section">
              <h2>Syarat &amp; Ketentuan</h2>
              <div className="doc-terms-box">
                {quotation.terms_and_conditions}
              </div>
            </section>
          )}

          <footer className="doc-footer-note">
            <span>
              {companyName} · {quotation.quotation_number}
            </span>
            <span>Dokumen penawaran resmi — dibuat melalui sistem Cakra Labs</span>
          </footer>
        </div>
      </article>
    </>
  );
}
