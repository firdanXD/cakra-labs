import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, CreditCard } from "lucide-react";
import InvoiceDetailActions from "@/components/admin/InvoiceDetailActions";
import ReconcileTransactionButton from "@/components/admin/ReconcileTransactionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import EmptyState from "@/components/admin/ui/EmptyState";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INVOICE_STATUS_META,
  INVOICE_TYPE_LABEL,
  PAYMENT_STATUS_META,
  formatDateId,
  formatDateTimeId,
  formatEventMeta,
  formatIdr,
  formatPaymentType,
} from "@/lib/billing/format";
import { revealStoredToken } from "@/lib/billing/tokens";
import { uuidSchema } from "@/lib/billing/validators";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Invoice",
};

export default async function AdminInvoiceDetailPage({ params }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!invoice) notFound();

  const [itemsRes, clientRes, quoteRes, paymentsRes, eventsRes] = await Promise.all([
    supabase.from("invoice_items").select("*").eq("invoice_id", invoice.id).order("sort_order", { ascending: true }),
    supabase.from("clients").select("id, name, company_name, email, phone, address").eq("id", invoice.client_id).maybeSingle(),
    invoice.quotation_id
      ? supabase.from("quotations").select("id, quotation_number, total_idr").eq("id", invoice.quotation_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("payment_transactions").select("id, order_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status, settlement_time, expiry_time, created_at").eq("invoice_id", invoice.id).order("created_at", { ascending: false }),
    supabase.from("invoice_events").select("*").eq("invoice_id", invoice.id).order("created_at", { ascending: false }),
  ]);

  const items = itemsRes.data || [];
  const client = clientRes.data || null;
  const quotation = quoteRes.data || null;
  const payments = paymentsRes.data || [];
  const events = eventsRes.data || [];

  const revealedToken = revealStoredToken(invoice.public_token_encrypted);
  const shareUrl = revealedToken ? `${getSiteUrl()}/invoice/${revealedToken}` : null;

  return (
    <>
      <AdminPageHeader
        backHref="/admin/invoices"
        backLabel="Kembali ke Invoices"
        title={invoice.invoice_number}
        monoTitle
        description={invoice.project_name}
        meta={<StatusBadge status={invoice.status} map={INVOICE_STATUS_META} />}
        actions={
          <div className="admin-head-summary">
            <span className="admin-kpi-label">Sisa Tagihan</span>
            <strong className="admin-kpi-value admin-mono">
              {formatIdr(invoice.remaining_idr)}
            </strong>
          </div>
        }
      />

      <div className="admin-detail-grid">
        <div className="admin-detail-main">
          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Ringkasan Tagihan</h2>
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
              <dt>Referensi quotation</dt>
              <dd>
                {quotation ? (
                  <Link href={`/admin/quotations/${quotation.id}`} className="admin-link admin-mono">
                    {quotation.quotation_number}
                  </Link>
                ) : "-"}
              </dd>
              <dt>Jenis tagihan</dt>
              <dd>{invoice.milestone_label || INVOICE_TYPE_LABEL[invoice.invoice_type] || invoice.invoice_type}</dd>
              <dt>Tanggal terbit</dt>
              <dd>{formatDateId(invoice.issued_at || invoice.invoice_date)}</dd>
              <dt>Jatuh tempo</dt>
              <dd>{invoice.due_date ? formatDateId(invoice.due_date) : "-"}</dd>
              <dt>Total invoice</dt>
              <dd className="admin-mono">{formatIdr(invoice.total_idr)}</dd>
              <dt>Sudah dibayar</dt>
              <dd className="admin-mono" style={{ color: "var(--a-success-fg)", fontWeight: 600 }}>
                {formatIdr(invoice.paid_idr)}
              </dd>
              <dt>Sisa tagihan</dt>
              <dd className="admin-mono" style={{ fontWeight: 700 }}>{formatIdr(invoice.remaining_idr)}</dd>
            </dl>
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
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td>
                        <strong>{it.item_name}</strong>
                        {it.description && <div className="admin-muted">{it.description}</div>}
                      </td>
                      <td className="admin-mono is-num">{it.quantity} {it.unit}</td>
                      <td className="admin-mono is-num">{formatIdr(it.unit_price_idr)}</td>
                      <td className="admin-mono is-num"><strong>{formatIdr(it.line_total_idr)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-mobile-cards">
              {items.map((it) => (
                <article key={it.id} className="admin-row-card">
                  <strong>{it.item_name}</strong>
                  {it.description && <div className="admin-muted">{it.description}</div>}
                  <div className="admin-row-card-grid">
                    <div className="admin-row-card-kv">
                      <span>Qty</span>
                      <strong className="admin-mono">{it.quantity} {it.unit}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Subtotal</span>
                      <strong className="admin-mono">{formatIdr(it.line_total_idr)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="admin-detail-side">
          <InvoiceDetailActions
            invoice={invoice}
            client={client}
            initialShareUrl={shareUrl}
          />

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Status Invoice</h2>
              <Activity size={16} style={{ color: "var(--a-text-3)" }} aria-hidden="true" />
            </div>
            {events.length === 0 ? (
              <EmptyState icon={Activity} title="Belum ada riwayat perubahan status" />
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

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Transaksi Midtrans ({payments.length})</h2>
        </div>
        {payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Belum ada transaksi Midtrans"
            description="Transaksi akan tercatat otomatis saat pelanggan menekan Bayar Sekarang."
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Metode</th>
                    <th className="is-num">Nominal</th>
                    <th>Status</th>
                    <th>Waktu</th>
                    <th className="is-actions">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((tx) => (
                    <tr key={tx.id}>
                      <td className="admin-mono admin-nowrap">{tx.order_id}</td>
                      <td>{formatPaymentType(tx.payment_type)}</td>
                      <td className="admin-mono is-num">
                        {formatIdr(tx.gross_amount_idr)}
                        {Number(tx.refunded_amount_idr || 0) > 0 && (
                          <div className="admin-muted">
                            Refund: -{formatIdr(tx.refunded_amount_idr)}
                          </div>
                        )}
                      </td>
                      <td><StatusBadge status={tx.transaction_status} map={PAYMENT_STATUS_META} /></td>
                      <td className="admin-muted admin-nowrap">{formatDateTimeId(tx.settlement_time || tx.created_at)}</td>
                      <td className="is-actions">
                        <ReconcileTransactionButton
                          transactionId={tx.id}
                          orderId={tx.order_id}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {payments.map((tx) => (
                <article key={tx.id} className="admin-row-card">
                  <div className="admin-row-card-head">
                    <span className="admin-mono" style={{ fontSize: 13 }}>{tx.order_id}</span>
                    <StatusBadge status={tx.transaction_status} map={PAYMENT_STATUS_META} />
                  </div>
                  <div className="admin-row-card-grid">
                    <div className="admin-row-card-kv">
                      <span>Nominal</span>
                      <strong className="admin-mono">{formatIdr(tx.gross_amount_idr)}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Metode</span>
                      <strong>{formatPaymentType(tx.payment_type)}</strong>
                    </div>
                  </div>
                  {Number(tx.refunded_amount_idr || 0) > 0 && (
                    <div className="admin-muted admin-mono">
                      Refund tercatat: -{formatIdr(tx.refunded_amount_idr)}
                    </div>
                  )}
                  <div className="admin-row-card-foot">
                    <span className="admin-muted">{formatDateTimeId(tx.settlement_time || tx.created_at)}</span>
                    <ReconcileTransactionButton
                      transactionId={tx.id}
                      orderId={tx.order_id}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
