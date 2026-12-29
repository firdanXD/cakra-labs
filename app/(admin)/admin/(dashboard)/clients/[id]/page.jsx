import Link from "next/link";
import { notFound } from "next/navigation";
import { CreditCard, FileSpreadsheet, Inbox, Receipt } from "lucide-react";
import { ClientForm } from "@/components/admin/ClientForm";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import EmptyState from "@/components/admin/ui/EmptyState";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INQUIRY_STATUS_META,
  INVOICE_STATUS_META,
  PAYMENT_STATUS_META,
  QUOTATION_STATUS_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
  formatPaymentType,
} from "@/lib/billing/format";
import { uuidSchema } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Pelanggan",
};

export default async function AdminClientDetailPage({ params }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!client) notFound();

  const [inquiriesRes, quotationsRes, invoicesRes] = await Promise.all([
    supabase
      .from("project_inquiries")
      .select("id, inquiry_number, service_type, status, created_at")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("quotations")
      .select("id, quotation_number, project_name, total_idr, status, created_at")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select(
        "id, invoice_number, project_name, total_idr, paid_idr, remaining_idr, status, due_date, created_at",
      )
      .eq("client_id", client.id)
      .order("created_at", { ascending: false }),
  ]);

  const inquiries = inquiriesRes.data || [];
  const quotations = quotationsRes.data || [];
  const invoices = invoicesRes.data || [];

  let payments = [];
  if (invoices.length > 0) {
    const { data: paymentRows } = await supabase
      .from("payment_transactions")
      .select(
        "id, invoice_id, order_id, payment_type, gross_amount_idr, transaction_status, settlement_time, created_at",
      )
      .in(
        "invoice_id",
        invoices.map((inv) => inv.id),
      )
      .order("created_at", { ascending: false });
    payments = paymentRows || [];
  }

  return (
    <>
      <AdminPageHeader
        backHref="/admin/clients"
        backLabel="Kembali ke Clients"
        title={client.name}
        description={client.company_name || "Pelanggan individu"}
        meta={
          <>
            {client.email && (
              <span className="admin-badge admin-badge--neutral">{client.email}</span>
            )}
            {client.phone && (
              <span className="admin-badge admin-badge--neutral admin-mono">
                {client.phone}
              </span>
            )}
          </>
        }
      />

      <div className="admin-detail-grid">
        <div className="admin-detail-main">
          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Quotation ({quotations.length})</h2>
            </div>
            {quotations.length === 0 ? (
              <EmptyState icon={FileSpreadsheet} title="Belum ada quotation" />
            ) : (
              <>
                <div className="admin-table-wrap admin-table-desktop">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nomor</th>
                        <th>Proyek</th>
                        <th className="is-num">Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quotations.map((q) => (
                        <tr key={q.id}>
                          <td className="admin-mono">
                            <Link href={`/admin/quotations/${q.id}`} className="admin-link">
                              {q.quotation_number}
                            </Link>
                          </td>
                          <td>{q.project_name}</td>
                          <td className="admin-mono is-num">{formatIdr(q.total_idr)}</td>
                          <td><StatusBadge status={q.status} map={QUOTATION_STATUS_META} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-mobile-cards">
                  {quotations.map((q) => (
                    <article key={q.id} className="admin-row-card">
                      <div className="admin-row-card-head">
                        <Link href={`/admin/quotations/${q.id}`} className="admin-link admin-mono">
                          {q.quotation_number}
                        </Link>
                        <StatusBadge status={q.status} map={QUOTATION_STATUS_META} />
                      </div>
                      <div>{q.project_name}</div>
                      <strong className="admin-mono">{formatIdr(q.total_idr)}</strong>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Invoice ({invoices.length})</h2>
            </div>
            {invoices.length === 0 ? (
              <EmptyState icon={Receipt} title="Belum ada invoice" />
            ) : (
              <>
                <div className="admin-table-wrap admin-table-desktop">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nomor</th>
                        <th>Proyek</th>
                        <th className="is-num">Total</th>
                        <th className="is-num">Sisa</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="admin-mono">
                            <Link href={`/admin/invoices/${inv.id}`} className="admin-link">
                              {inv.invoice_number}
                            </Link>
                          </td>
                          <td>{inv.project_name}</td>
                          <td className="admin-mono is-num">{formatIdr(inv.total_idr)}</td>
                          <td className="admin-mono is-num">{formatIdr(inv.remaining_idr)}</td>
                          <td><StatusBadge status={inv.status} map={INVOICE_STATUS_META} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-mobile-cards">
                  {invoices.map((inv) => (
                    <article key={inv.id} className="admin-row-card">
                      <div className="admin-row-card-head">
                        <Link href={`/admin/invoices/${inv.id}`} className="admin-link admin-mono">
                          {inv.invoice_number}
                        </Link>
                        <StatusBadge status={inv.status} map={INVOICE_STATUS_META} />
                      </div>
                      <div>{inv.project_name}</div>
                      <div className="admin-row-card-grid">
                        <div className="admin-row-card-kv">
                          <span>Total</span>
                          <strong className="admin-mono">{formatIdr(inv.total_idr)}</strong>
                        </div>
                        <div className="admin-row-card-kv">
                          <span>Sisa</span>
                          <strong className="admin-mono">{formatIdr(inv.remaining_idr)}</strong>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Inquiry ({inquiries.length})</h2>
            </div>
            {inquiries.length === 0 ? (
              <EmptyState icon={Inbox} title="Belum ada inquiry terhubung" />
            ) : (
              <>
                <div className="admin-table-wrap admin-table-desktop">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nomor</th>
                        <th>Layanan</th>
                        <th>Status</th>
                        <th>Tanggal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inquiries.map((inq) => (
                        <tr key={inq.id}>
                          <td className="admin-mono">
                            <Link href={`/admin/inquiries/${inq.id}`} className="admin-link">
                              {inq.inquiry_number}
                            </Link>
                          </td>
                          <td>{inq.service_type}</td>
                          <td><StatusBadge status={inq.status} map={INQUIRY_STATUS_META} /></td>
                          <td className="admin-muted">{formatDateId(inq.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-mobile-cards">
                  {inquiries.map((inq) => (
                    <article key={inq.id} className="admin-row-card">
                      <div className="admin-row-card-head">
                        <Link href={`/admin/inquiries/${inq.id}`} className="admin-link admin-mono">
                          {inq.inquiry_number}
                        </Link>
                        <StatusBadge status={inq.status} map={INQUIRY_STATUS_META} />
                      </div>
                      <div className="admin-muted">{inq.service_type} · {formatDateId(inq.created_at)}</div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Pembayaran ({payments.length})</h2>
            </div>
            {payments.length === 0 ? (
              <EmptyState icon={CreditCard} title="Belum ada transaksi pembayaran" />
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
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((trx) => (
                        <tr key={trx.id}>
                          <td className="admin-mono">
                            {trx.invoice_id ? (
                              <Link href={`/admin/invoices/${trx.invoice_id}`} className="admin-link">
                                {trx.order_id}
                              </Link>
                            ) : trx.order_id}
                          </td>
                          <td>{formatPaymentType(trx.payment_type)}</td>
                          <td className="admin-mono is-num">{formatIdr(trx.gross_amount_idr)}</td>
                          <td><StatusBadge status={trx.transaction_status} map={PAYMENT_STATUS_META} /></td>
                          <td className="admin-muted">{formatDateTimeId(trx.settlement_time || trx.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-mobile-cards">
                  {payments.map((trx) => (
                    <article key={trx.id} className="admin-row-card">
                      <div className="admin-row-card-head">
                        <span className="admin-mono" style={{ fontSize: 13 }}>{trx.order_id}</span>
                        <StatusBadge status={trx.transaction_status} map={PAYMENT_STATUS_META} />
                      </div>
                      <div className="admin-row-card-grid">
                        <div className="admin-row-card-kv">
                          <span>Nominal</span>
                          <strong className="admin-mono">{formatIdr(trx.gross_amount_idr)}</strong>
                        </div>
                        <div className="admin-row-card-kv">
                          <span>Metode</span>
                          <strong>{formatPaymentType(trx.payment_type)}</strong>
                        </div>
                      </div>
                      <div className="admin-muted">{formatDateTimeId(trx.settlement_time || trx.created_at)}</div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <div className="admin-detail-side">
          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Edit Data Pelanggan</h2>
            </div>
            <ClientForm mode="edit" initialData={client} />
          </section>
        </div>
      </div>
    </>
  );
}
