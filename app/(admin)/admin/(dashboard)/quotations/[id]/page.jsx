import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, AlertTriangle, Receipt } from "lucide-react";
import QuotationDetailActions from "@/components/admin/QuotationDetailActions";
import QuotationEditor from "@/components/admin/QuotationEditor";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import EmptyState from "@/components/admin/ui/EmptyState";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INVOICE_STATUS_META,
  INVOICE_TYPE_LABEL,
  QUOTATION_PAYMENT_STATUS_META,
  QUOTATION_STATUS_META,
  formatDateId,
  formatDateTimeId,
  formatEventMeta,
  formatIdr,
} from "@/lib/billing/format";
import { calculateQuotationPaymentProgress } from "@/lib/billing/invoice-logic";
import { revealStoredToken } from "@/lib/billing/tokens";
import { uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Quotation",
};

export default async function AdminQuotationDetailPage({ params }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const { data: quotation } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!quotation) notFound();

  const [itemsRes, clientRes, eventsRes, clientsRes, categoriesRes, settingsRes, invoicesRes] =
    await Promise.all([
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotation.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("clients")
        .select("id, name, company_name, email, phone, address")
        .eq("id", quotation.client_id)
        .maybeSingle(),
      supabase
        .from("quotation_events")
        .select("*")
        .eq("quotation_id", quotation.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("clients")
        .select("id, name, company_name, email, phone")
        .order("name", { ascending: true })
        .limit(200),
      supabase
        .from("service_categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("business_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("invoices")
        .select(
          "id, invoice_number, invoice_type, milestone_label, total_idr, paid_idr, remaining_idr, status, due_date, paid_at, created_at",
        )
        .eq("quotation_id", quotation.id)
        .order("created_at", { ascending: true }),
    ]);

  const items = itemsRes.data || [];
  const client = clientRes.data || null;
  const events = eventsRes.data || [];
  const invoices = invoicesRes.data || [];
  let transactions = [];
  if (invoices.length > 0) {
    const { data: txData } = await supabase
      .from("payment_transactions")
      .select(
        "invoice_id, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status",
      )
      .in(
        "invoice_id",
        invoices.map((inv) => inv.id),
      );
    transactions = txData || [];
  }

  const paymentProgress = calculateQuotationPaymentProgress({
    quotation,
    invoices,
    transactions,
  });
  const paymentFillClass =
    paymentProgress.paymentStatus === "paid"
      ? "is-success"
      : paymentProgress.paymentStatus === "partially_paid"
        ? "is-info"
        : "is-warning";

  const paymentTerms = Array.isArray(quotation.payment_terms)
    ? quotation.payment_terms
    : [];

  const revealedToken = revealStoredToken(quotation.public_token_encrypted);
  const shareUrl = revealedToken
    ? `${getSiteUrl()}/quotation/${revealedToken}`
    : null;

  return (
    <>
      <AdminPageHeader
        backHref="/admin/quotations"
        backLabel="Kembali ke Quotations"
        title={quotation.quotation_number}
        monoTitle
        description={quotation.project_name}
        meta={
          <>
            <StatusBadge status={quotation.status} map={QUOTATION_STATUS_META} />
            <StatusBadge
              status={paymentProgress.paymentStatus}
              map={QUOTATION_PAYMENT_STATUS_META}
            />
          </>
        }
        actions={
          <div className="admin-head-summary">
            <span className="admin-kpi-label">Total Quotation</span>
            <strong className="admin-kpi-value admin-mono">
              {formatIdr(quotation.total_idr)}
            </strong>
          </div>
        }
      />

      <div className="admin-detail-grid">
        <div className="admin-detail-main">
          <section className="admin-card" style={{ display: "grid", gap: 16 }}>
        <div className="admin-card-head" style={{ marginBottom: 0 }}>
          <h2>Progres Pembayaran Quotation</h2>
          <StatusBadge
            status={paymentProgress.paymentStatus}
            map={QUOTATION_PAYMENT_STATUS_META}
          />
        </div>

        <div
          style={{ display: "grid", gap: 6 }}
          aria-label={`Progres pembayaran ${paymentProgress.paymentPercentage}%`}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 6,
              fontSize: 13,
            }}
          >
            <span className="admin-muted">
              Dihitung otomatis dari transaksi Midtrans terverifikasi pada invoice aktif.
            </span>
            <strong className="admin-mono" style={{ color: "var(--a-ink)" }}>
              {paymentProgress.paymentPercentage}%
            </strong>
          </div>
          <div
            className="admin-progress-track"
            role="progressbar"
            aria-valuenow={paymentProgress.paymentPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`admin-progress-fill ${paymentFillClass}`}
              style={{ width: `${paymentProgress.paymentPercentage}%` }}
            />
          </div>
        </div>

        {paymentProgress.cancelledPaidIdr > 0 && (
          <div className="admin-alert admin-alert--warning" role="status">
            <AlertTriangle size={17} aria-hidden="true" />
            <div className="admin-alert-body">
              Perhatian: terdapat pembayaran terverifikasi sebesar{" "}
              <strong className="admin-mono">
                {formatIdr(paymentProgress.cancelledPaidIdr)}
              </strong>{" "}
              pada invoice yang dibatalkan/kedaluwarsa. Nominal tersebut tidak dihitung
              ke progres quotation dan perlu direkonsiliasi/refund.
            </div>
          </div>
        )}

        <dl className="admin-dl">
          <dt>Total nilai quotation</dt>
          <dd className="admin-mono"><strong>{formatIdr(paymentProgress.quotationTotalIdr)}</strong></dd>
          <dt>Total invoice aktif</dt>
          <dd className="admin-mono">
            {formatIdr(paymentProgress.activeInvoicedIdr)}{" "}
            <span className="admin-muted" style={{ fontFamily: "inherit" }}>
              ({paymentProgress.activeInvoiceCount} invoice aktif
              {paymentProgress.cancelledInvoiceCount > 0
                ? `, ${paymentProgress.cancelledInvoiceCount} dibatalkan/kedaluwarsa tidak dihitung`
                : ""}
              )
            </span>
          </dd>
          <dt>Total pembayaran diterima</dt>
          <dd className="admin-mono" style={{ fontWeight: 700, color: "var(--a-success-fg)" }}>
            {formatIdr(paymentProgress.paidIdr)}
          </dd>
          {paymentProgress.refundedIdr > 0 && (
            <>
              <dt>Total refund tercatat</dt>
              <dd className="admin-mono">- {formatIdr(paymentProgress.refundedIdr)}</dd>
            </>
          )}
          <dt>Sisa belum ditagihkan</dt>
          <dd className="admin-mono">{formatIdr(paymentProgress.uninvoicedIdr)}</dd>
          <dt>Sisa belum dibayar</dt>
          <dd className="admin-mono">{formatIdr(paymentProgress.unpaidIdr)}</dd>
          <dt>Persentase pembayaran</dt>
          <dd className="admin-mono">{paymentProgress.paymentPercentage}%</dd>
        </dl>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Invoice Terkait ({invoices.length})</h2>
        </div>
        {invoices.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Belum ada invoice terkait"
            description="Terbitkan invoice Full Payment, DP, atau Termin setelah quotation disetujui."
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nomor Invoice</th>
                    <th>Jenis / Termin</th>
                    <th className="is-num">Total Invoice</th>
                    <th className="is-num">Sudah Dibayar</th>
                    <th className="is-num">Sisa Tagihan</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => {
                    const isInactive = ["cancelled", "expired"].includes(inv.status);
                    return (
                      <tr key={inv.id} style={isInactive ? { opacity: 0.65 } : undefined}>
                        <td className="admin-mono admin-nowrap">
                          <Link href={`/admin/invoices/${inv.id}`} className="admin-link">
                            {inv.invoice_number}
                          </Link>
                        </td>
                        <td>
                          {inv.milestone_label || INVOICE_TYPE_LABEL[inv.invoice_type] || inv.invoice_type}
                          {isInactive && <div className="admin-muted">Tidak dihitung</div>}
                        </td>
                        <td className="admin-mono is-num">{formatIdr(inv.total_idr)}</td>
                        <td className="admin-mono is-num">{formatIdr(inv.paid_idr)}</td>
                        <td className="admin-mono is-num">
                          {isInactive ? "-" : formatIdr(inv.remaining_idr)}
                        </td>
                        <td><StatusBadge status={inv.status} map={INVOICE_STATUS_META} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {invoices.map((inv) => {
                const isInactive = ["cancelled", "expired"].includes(inv.status);
                return (
                  <article key={inv.id} className="admin-row-card" style={isInactive ? { opacity: 0.7 } : undefined}>
                    <div className="admin-row-card-head">
                      <div className="admin-row-card-title">
                        <Link href={`/admin/invoices/${inv.id}`} className="admin-link admin-mono">
                          {inv.invoice_number}
                        </Link>
                        <span className="admin-muted">
                          {inv.milestone_label || INVOICE_TYPE_LABEL[inv.invoice_type] || inv.invoice_type}
                          {isInactive ? " (Tidak dihitung)" : ""}
                        </span>
                      </div>
                      <StatusBadge status={inv.status} map={INVOICE_STATUS_META} />
                    </div>
                    <div className="admin-row-card-grid">
                      <div className="admin-row-card-kv">
                        <span>Total</span>
                        <strong className="admin-mono">{formatIdr(inv.total_idr)}</strong>
                      </div>
                      <div className="admin-row-card-kv">
                        <span>Sudah Dibayar</span>
                        <strong className="admin-mono">{formatIdr(inv.paid_idr)}</strong>
                      </div>
                      <div className="admin-row-card-kv">
                        <span>Sisa Tagihan</span>
                        <strong className="admin-mono">{isInactive ? "-" : formatIdr(inv.remaining_idr)}</strong>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Rincian Item ({items.length})</h2>
        </div>
        <div className="admin-table-wrap admin-table-desktop">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="is-num">Qty</th>
                <th className="is-num">Harga Satuan</th>
                <th className="is-num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.item_name}</strong>
                    {item.description && <div className="admin-muted">{item.description}</div>}
                  </td>
                  <td className="admin-mono is-num">{item.quantity} {item.unit}</td>
                  <td className="admin-mono is-num">{formatIdr(item.unit_price_idr)}</td>
                  <td className="admin-mono is-num"><strong>{formatIdr(item.line_total_idr)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-mobile-cards">
          {items.map((item) => (
            <article key={item.id} className="admin-row-card">
              <strong>{item.item_name}</strong>
              {item.description && <div className="admin-muted">{item.description}</div>}
              <div className="admin-row-card-grid">
                <div className="admin-row-card-kv">
                  <span>Qty</span>
                  <strong className="admin-mono">{item.quantity} {item.unit}</strong>
                </div>
                <div className="admin-row-card-kv">
                  <span>Subtotal</span>
                  <strong className="admin-mono">{formatIdr(item.line_total_idr)}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Ringkasan Quotation</h2>
        </div>
        <dl className="admin-dl">
          <dt>Pelanggan</dt>
          <dd>
            {client ? (
              <Link href={`/admin/clients/${client.id}`} className="admin-link">
                {client.name}
                {client.company_name ? ` (${client.company_name})` : ""}
              </Link>
            ) : "-"}
          </dd>
          <dt>Kategori layanan</dt>
          <dd>{quotation.service_type || "-"}</dd>
          <dt>Tanggal quotation</dt>
          <dd>{formatDateId(quotation.quotation_date)}</dd>
          <dt>Berlaku hingga</dt>
          <dd>{quotation.valid_until ? formatDateId(quotation.valid_until) : "-"}</dd>
          <dt>Estimasi pengerjaan</dt>
          <dd>{quotation.estimated_duration || "-"}</dd>
          <dt>Skema pembayaran</dt>
          <dd style={{ textTransform: "uppercase", fontSize: 13 }}>{quotation.payment_scheme}</dd>
          <dt>Subtotal</dt>
          <dd className="admin-mono">{formatIdr(quotation.subtotal_idr)}</dd>
          <dt>Diskon</dt>
          <dd className="admin-mono">- {formatIdr(quotation.discount_idr)}</dd>
          {quotation.tax_enabled && (
            <>
              <dt>Pajak ({quotation.tax_rate}%)</dt>
              <dd className="admin-mono">{formatIdr(quotation.tax_idr)}</dd>
            </>
          )}
          <dt>Total</dt>
          <dd className="admin-mono" style={{ fontWeight: 700 }}>{formatIdr(quotation.total_idr)}</dd>
        </dl>
      </section>

      {paymentTerms.length > 0 && (
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Tahapan Pembayaran</h2>
          </div>
          <ul className="admin-timeline">
            {paymentTerms.map((term, idx) => (
              <li
                key={idx}
                className="admin-timeline-plain"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <strong>{term.label}</strong> ({term.percentage}%)
                  {term.dueDescription && (
                    <div className="admin-muted">{term.dueDescription}</div>
                  )}
                </div>
                <strong className="admin-mono">{formatIdr(term.amountIdr)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>

    <div className="admin-detail-side">
      <QuotationDetailActions
        quotation={quotation}
        client={client}
        initialShareUrl={shareUrl}
        paymentProgress={paymentProgress}
      />

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Riwayat Quotation</h2>
          <Activity size={16} style={{ color: "var(--a-text-3)" }} aria-hidden="true" />
        </div>
        {events.length === 0 ? (
          <EmptyState icon={Activity} title="Belum ada aktivitas tercatat" />
        ) : (
          <ul className="admin-feed-list">
            {events.map((ev) => {
              const meta = formatEventMeta(ev.event_type);
              return (
                <li key={ev.id} className="admin-feed-item">
                  <span
                    className={`admin-feed-icon admin-feed-icon--${meta.tone}`}
                    aria-hidden="true"
                  >
                    <Activity size={13} />
                  </span>
                  <div className="admin-feed-body">
                    <strong>{meta.label}</strong>
                    {ev.notes && <span style={{ color: "var(--a-text-2)" }}>{ev.notes}</span>}
                    <span>
                      {ev.actor_type} ({ev.actor_name || "-"}) · {formatDateTimeId(ev.created_at)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  </div>

      {quotation.status === "draft" && (
        <section style={{ display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 650, color: "var(--a-ink)" }}>
            Edit Draft Quotation
          </h2>
          <QuotationEditor
            mode="edit"
            clients={clientsRes.data || []}
            categories={categoriesRes.data || []}
            businessSettings={settingsRes.data || null}
            initialQuotation={quotation}
            initialItems={items}
          />
        </section>
      )}
    </>
  );
}
