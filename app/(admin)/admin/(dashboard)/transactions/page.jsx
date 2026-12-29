import Link from "next/link";
import { CheckCircle2, CreditCard, Search, Webhook, XCircle } from "lucide-react";
import ReconcileTransactionButton from "@/components/admin/ReconcileTransactionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import PaginationBar from "@/components/admin/ui/PaginationBar";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  PAYMENT_STATUS_META,
  formatDateTimeId,
  formatIdr,
  formatPaymentType,
} from "@/lib/billing/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Transactions",
};

const PAGE_SIZE = 20;

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

function buildTxFilterHref({ q, status, dateFrom, dateTo }) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (status && status !== "all") sp.set("status", status);
  if (dateFrom) sp.set("dateFrom", dateFrom);
  if (dateTo) sp.set("dateTo", dateTo);
  const qs = sp.toString();
  return qs ? `/admin/transactions?${qs}` : "/admin/transactions";
}

const QUICK_TX_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "settlement", label: "Berhasil" },
  { value: "pending", label: "Menunggu" },
  { value: "expire", label: "Kedaluwarsa" },
  { value: "cancel", label: "Dibatalkan" },
  { value: "refund", label: "Refund" },
];

export default async function AdminTransactionsPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = sanitizeSearch(params?.q);
  const status = String(params?.status || "all");
  const dateFrom = String(params?.dateFrom || "");
  const dateTo = String(params?.dateTo || "");
  const page = Math.max(1, Number.parseInt(String(params?.page || "1"), 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let txQuery = supabase
    .from("payment_transactions")
    .select(
      "id, invoice_id, order_id, midtrans_transaction_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status, settlement_time, created_at, invoices(invoice_number, project_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q) {
    txQuery = txQuery.or(
      `order_id.ilike.%${q}%,payment_type.ilike.%${q}%,midtrans_transaction_id.ilike.%${q}%`,
    );
  }
  if (status !== "all") {
    txQuery = txQuery.eq("transaction_status", status);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    txQuery = txQuery.gte("created_at", `${dateFrom}T00:00:00+07:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    txQuery = txQuery.lte("created_at", `${dateTo}T23:59:59+07:00`);
  }

  const [txRes, webhookRes] = await Promise.all([
    txQuery,
    supabase
      .from("webhook_events")
      .select(
        "id, order_id, transaction_status, gross_amount, signature_valid, processed, processing_result, error_message, received_at",
      )
      .order("received_at", { ascending: false })
      .limit(50),
  ]);

  const transactions = txRes.data || [];
  const total = txRes.count ?? transactions.length;
  const webhooks = webhookRes.data || [];

  const hasFilters = Boolean(q || status !== "all" || dateFrom || dateTo);

  return (
    <>
      <AdminPageHeader
        title="Transactions"
        count={total}
        description="Riwayat transaksi pembayaran Midtrans dan log verifikasi webhook SHA-512. Status Lunas hanya ditetapkan oleh webhook/rekonsiliasi terverifikasi."
      />

      <section className="admin-card">
        <form className="admin-toolbar" method="get" action="/admin/transactions">
          <div className="admin-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              name="q"
              className="admin-input"
              placeholder="Cari Order ID, metode, atau transaction ID..."
              defaultValue={q}
              aria-label="Cari transaksi"
            />
          </div>
          <CustomSelect
            name="status"
            defaultValue={status}
            ariaLabel="Filter status transaksi"
            options={[
              { value: "all", label: "Semua status" },
              ...Object.entries(PAYMENT_STATUS_META).map(([value, meta]) => ({
                value,
                label: meta.label,
              })),
            ]}
          />
          <input type="date" name="dateFrom" className="admin-input" defaultValue={dateFrom} aria-label="Dari tanggal" />
          <input type="date" name="dateTo" className="admin-input" defaultValue={dateTo} aria-label="Sampai tanggal" />
          <button type="submit" className="admin-btn admin-btn--secondary">
            Filter
          </button>
          {hasFilters && (
            <Link href="/admin/transactions" className="admin-btn admin-btn--ghost">
              Reset
            </Link>
          )}
        </form>

        {transactions.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Belum ada transaksi Midtrans"
            description="Transaksi akan tercatat otomatis saat pelanggan menekan Bayar Sekarang di halaman invoice."
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Invoice</th>
                    <th>Metode</th>
                    <th className="is-num">Gross Amount</th>
                    <th>Status</th>
                    <th>Waktu</th>
                    <th className="is-actions">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="admin-mono">{tx.order_id}</td>
                      <td>
                        {tx.invoice_id ? (
                          <Link href={`/admin/invoices/${tx.invoice_id}`} className="admin-link admin-mono admin-nowrap">
                            {tx.invoices?.invoice_number || "Detail"}
                          </Link>
                        ) : "-"}
                        {tx.invoices?.project_name && (
                          <div className="admin-muted">{tx.invoices.project_name}</div>
                        )}
                      </td>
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
                      <td className="admin-muted">{formatDateTimeId(tx.settlement_time || tx.created_at)}</td>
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
              {transactions.map((tx) => (
                <article key={tx.id} className="admin-row-card">
                  <div className="admin-row-card-head">
                    <div className="admin-row-card-title">
                      <span className="admin-mono" style={{ fontSize: 13 }}>{tx.order_id}</span>
                      {tx.invoice_id && (
                        <Link href={`/admin/invoices/${tx.invoice_id}`} className="admin-link admin-mono" style={{ fontSize: 12.5 }}>
                          {tx.invoices?.invoice_number || "Lihat Invoice"}
                        </Link>
                      )}
                    </div>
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

        <PaginationBar
          basePath="/admin/transactions"
          params={{ q, status, dateFrom, dateTo }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Riwayat Webhook Midtrans ({webhooks.length})</h2>
        </div>
        {webhooks.length === 0 ? (
          <EmptyState
            icon={Webhook}
            title="Belum ada notifikasi webhook diterima"
            description="Webhook HTTPS otomatis atau hasil rekonsiliasi Status API akan dicatat di sini."
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Status</th>
                    <th>Signature</th>
                    <th>Hasil</th>
                    <th>Diterima</th>
                  </tr>
                </thead>
                <tbody>
                  {webhooks.map((wh) => (
                    <tr key={wh.id}>
                      <td className="admin-mono">{wh.order_id || "-"}</td>
                      <td>{wh.transaction_status || "-"}</td>
                      <td>
                        <span
                          className={
                            "admin-badge " +
                            (wh.signature_valid ? "admin-badge--success" : "admin-badge--danger")
                          }
                        >
                          {wh.signature_valid ? (
                            <CheckCircle2 size={13} aria-hidden="true" />
                          ) : (
                            <XCircle size={13} aria-hidden="true" />
                          )}
                          <span>{wh.signature_valid ? "Valid" : "Invalid"}</span>
                        </span>
                      </td>
                      <td className="admin-mono">
                        {wh.processing_result || (wh.processed ? "OK" : "PENDING")}
                        {wh.error_message && (
                          <div className="admin-muted" style={{ fontFamily: "inherit" }}>
                            {wh.error_message}
                          </div>
                        )}
                      </td>
                      <td className="admin-muted">{formatDateTimeId(wh.received_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {webhooks.map((wh) => (
                <article key={wh.id} className="admin-row-card">
                  <div className="admin-row-card-head">
                    <span className="admin-mono" style={{ fontSize: 13 }}>{wh.order_id || "-"}</span>
                    <span
                      className={
                        "admin-badge " +
                        (wh.signature_valid ? "admin-badge--success" : "admin-badge--danger")
                      }
                    >
                      {wh.signature_valid ? (
                        <CheckCircle2 size={12} aria-hidden="true" />
                      ) : (
                        <XCircle size={12} aria-hidden="true" />
                      )}
                      <span>{wh.signature_valid ? "Valid" : "Invalid"}</span>
                    </span>
                  </div>
                  <div className="admin-row-card-grid">
                    <div className="admin-row-card-kv">
                      <span>Status</span>
                      <strong>{wh.transaction_status || "-"}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Hasil</span>
                      <strong className="admin-mono">
                        {wh.processing_result || (wh.processed ? "OK" : "PENDING")}
                      </strong>
                    </div>
                  </div>
                  {wh.error_message && <div className="admin-muted">{wh.error_message}</div>}
                  <div className="admin-muted">{formatDateTimeId(wh.received_at)}</div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
