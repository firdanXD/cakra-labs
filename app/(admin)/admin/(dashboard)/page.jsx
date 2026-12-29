import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Calendar,
  ChevronDown,
  CreditCard,
  DollarSign,
  FileSpreadsheet,
  Percent,
  Plus,
  Receipt,
  Users,
} from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import {
  InvoiceStatusBarChart,
  PaymentMethodDonutChart,
  RevenueAreaChart,
} from "@/components/admin/ui/DashboardCharts";
import EmptyState from "@/components/admin/ui/EmptyState";
import StatCard from "@/components/admin/ui/StatCard";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INVOICE_STATUS_META,
  PAYMENT_STATUS_META,
  formatDateTimeId,
  formatEventMeta,
  formatIdr,
  formatPaymentType,
} from "@/lib/billing/format";
import {
  calculateQuotationPaymentProgress,
  calculateVerifiedTransactionNetPaidIdr,
} from "@/lib/billing/invoice-logic";
import { invoiceStatuses } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard",
};

const DONUT_COLORS = ["#1a73e8", "#14b8a6", "#8b5cf6", "#f59e0b", "#ec4899"];
const BAR_GRADIENTS = {
  paid: "linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)",
  active: "linear-gradient(180deg, #2dd4bf 0%, #0d9488 100%)",
  partial: "linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%)",
  draft: "linear-gradient(180deg, #fbbf24 0%, #d97706 100%)",
  closed: "linear-gradient(180deg, #fb7185 0%, #e11d48 100%)",
};
const PROGRESS_COLORS = ["#1a73e8", "#14b8a6", "#8b5cf6", "#f59e0b", "#ec4899"];

function formatShortDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(d);
}

function initialsFrom(text) {
  const clean = String(text || "CL").trim();
  return clean.slice(0, 2).toUpperCase();
}

export default async function AdminDashboardPage({ searchParams }) {
  const { supabase, profile } = await requireAdmin();
  const params = await searchParams;
  const dateFrom = /^\d{4}-\d{2}-\d{2}$/.test(String(params?.dateFrom || ""))
    ? String(params.dateFrom)
    : "";
  const dateTo = /^\d{4}-\d{2}-\d{2}$/.test(String(params?.dateTo || ""))
    ? String(params.dateTo)
    : "";
  const invStatusFilter = invoiceStatuses.includes(String(params?.invoiceStatus || ""))
    ? String(params.invoiceStatus)
    : "all";
  const nowIso = new Date().toISOString();

  let invoicesQuery = supabase
    .from("invoices")
    .select("id, quotation_id, total_idr, paid_idr, remaining_idr, status, due_date, invoice_date");
  if (dateFrom) invoicesQuery = invoicesQuery.gte("invoice_date", dateFrom);
  if (dateTo) invoicesQuery = invoicesQuery.lte("invoice_date", dateTo);
  if (invStatusFilter !== "all") invoicesQuery = invoicesQuery.eq("status", invStatusFilter);

  const [
    clientsCount,
    inquiriesCount,
    newInquiriesCount,
    quotationsRes,
    invoicesRes,
    paidTransactionsRes,
    recentTransactionsRes,
    recentActivityRes,
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("project_inquiries").select("id", { count: "exact", head: true }),
    supabase.from("project_inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase
      .from("quotations")
      .select("id, quotation_number, project_name, total_idr, status, clients(name)")
      .order("created_at", { ascending: false })
      .limit(5),
    invoicesQuery,
    supabase
      .from("payment_transactions")
      .select("invoice_id, payment_type, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status, settlement_time, created_at")
      .in("transaction_status", ["settlement", "capture", "partial_refund"])
      .order("settlement_time", { ascending: true }),
    supabase
      .from("payment_transactions")
      .select("id, invoice_id, order_id, payment_type, gross_amount_idr, transaction_status, settlement_time, created_at, invoices(invoice_number, clients(name))")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("audit_logs")
      .select("id, actor_email, action, entity_type, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const invoiceRows = invoicesRes.data || [];
  const activeInvoiceRows = invoiceRows.filter(
    (r) => !["cancelled", "expired"].includes(r.status),
  );
  const totalInvoiceValue = activeInvoiceRows.reduce(
    (s, r) => s + Number(r.total_idr || 0),
    0,
  );
  const unpaidCount = invoiceRows.filter((r) =>
    ["sent", "unpaid", "pending", "partially_paid", "overdue"].includes(r.status),
  ).length;
  const overdueCount = invoiceRows.filter(
    (r) =>
      r.status === "overdue" ||
      (["sent", "unpaid", "pending", "partially_paid"].includes(r.status) &&
        r.due_date &&
        r.due_date < nowIso),
  ).length;

  const paidRows = paidTransactionsRes.data || [];
  const totalRevenueIdr = paidRows.reduce(
    (sum, row) => sum + calculateVerifiedTransactionNetPaidIdr(row),
    0,
  );
  const collectionPct =
    totalInvoiceValue <= 0
      ? 0
      : totalRevenueIdr >= totalInvoiceValue
        ? 100
        : Math.min(99, Math.round((totalRevenueIdr / totalInvoiceValue) * 100));

  // Build real cumulative revenue area points
  let runningRevenue = 0;
  const revenuePoints = paidRows.map((row) => {
    runningRevenue += calculateVerifiedTransactionNetPaidIdr(row);
    return {
      label: formatShortDate(row.settlement_time || row.created_at),
      amount: runningRevenue,
    };
  });

  // Build real invoice status bar data
  const statusBarData = [
    {
      key: "paid",
      label: "Lunas",
      count: invoiceRows.filter((r) => r.status === "paid").length,
      gradient: BAR_GRADIENTS.paid,
    },
    {
      key: "active",
      label: "Terkirim",
      count: invoiceRows.filter((r) => ["sent", "unpaid", "pending"].includes(r.status)).length,
      gradient: BAR_GRADIENTS.active,
    },
    {
      key: "partial",
      label: "Sebagian",
      count: invoiceRows.filter((r) => r.status === "partially_paid").length,
      gradient: BAR_GRADIENTS.partial,
    },
    {
      key: "draft",
      label: "Draft",
      count: invoiceRows.filter((r) => r.status === "draft").length,
      gradient: BAR_GRADIENTS.draft,
    },
    {
      key: "closed",
      label: "Batal/Exp",
      count: invoiceRows.filter((r) => ["cancelled", "expired", "overdue"].includes(r.status)).length,
      gradient: BAR_GRADIENTS.closed,
    },
  ];

  // Build real payment method donut slices
  const methodBuckets = new Map();
  for (const row of paidRows) {
    const label = formatPaymentType(row.payment_type);
    const key = label.toLowerCase();
    const prev = methodBuckets.get(key) || { key, label, count: 0 };
    prev.count += 1;
    methodBuckets.set(key, prev);
  }
  const donutSlices = Array.from(methodBuckets.values())
    .sort((a, b) => b.count - a.count)
    .map((item, idx) => ({
      ...item,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

  // Build real quotation progress list
  const quotationsList = quotationsRes.data || [];
  const quotationProgressRows = quotationsList.map((qt, idx) => {
    const linkedInvoices = invoiceRows.filter((inv) => inv.quotation_id === qt.id);
    const linkedIds = new Set(linkedInvoices.map((inv) => inv.id));
    const linkedTx = paidRows.filter((tx) => linkedIds.has(tx.invoice_id));
    const progress = calculateQuotationPaymentProgress({
      quotation: qt,
      invoices: linkedInvoices,
      transactions: linkedTx,
    });
    return {
      qt,
      progress,
      color: PROGRESS_COLORS[idx % PROGRESS_COLORS.length],
    };
  });

  const recentTransactions = recentTransactionsRes.data || [];
  const recentActivity = recentActivityRes.data || [];
  const firstName = String(profile?.full_name || "Admin").split(/\s+/)[0];
  const hasActiveFilter = Boolean(dateFrom || dateTo || invStatusFilter !== "all");

  const invoiceStatusOptions = [
    { value: "all", label: "Semua status invoice" },
    ...Object.entries(INVOICE_STATUS_META).map(([value, meta]) => ({
      value,
      label: meta.label,
    })),
  ];

  return (
    <>
      <AdminPageHeader
        title="Admin Dashboard"
        description={`Selamat datang kembali, ${firstName}! Ringkasan operasional & pembayaran Cakra Labs hari ini.`}
        actions={
          <>
            <Link href="/admin/quotations/new" className="admin-btn admin-btn--secondary">
              <Plus size={15} aria-hidden="true" />
              <span>Quotation</span>
            </Link>
            <Link href="/admin/invoices/new" className="admin-btn admin-btn--primary">
              <Plus size={15} aria-hidden="true" />
              <span>Invoice</span>
            </Link>
          </>
        }
      />

      {/* Row 1 — 4 Reference-Style KPI Cards */}
      <section className="admin-kpi-grid--4" aria-label="Ringkasan utama">
        <StatCard
          label="Pendapatan"
          value={formatIdr(totalRevenueIdr)}
          trendLabel={`${paidRows.length} trx`}
          trendTone="positive"
          sub="Midtrans terverifikasi"
          icon={DollarSign}
          tileTone="blue"
          sparklinePoints={totalRevenueIdr > 0 ? [0, ...revenuePoints.map((p) => p.amount)] : undefined}
          mono
          href="/admin/transactions"
        />
        <StatCard
          label="Total Invoice"
          value={String(activeInvoiceRows.length)}
          trendLabel={unpaidCount > 0 ? `${unpaidCount} aktif` : "0 tertunda"}
          trendTone={unpaidCount > 0 ? "warning" : "positive"}
          sub={overdueCount > 0 ? `${overdueCount} jatuh tempo` : "Tidak ada jatuh tempo"}
          icon={Receipt}
          tileTone="violet"
          sparklinePoints={activeInvoiceRows.length > 0 ? [0, activeInvoiceRows.length] : undefined}
          mono
          href="/admin/invoices"
        />
        <StatCard
          label="Pelanggan"
          value={String(clientsCount.count ?? 0)}
          trendLabel={`${newInquiriesCount.count ?? 0} inq baru`}
          trendTone="positive"
          sub={`dari ${inquiriesCount.count ?? 0} total inquiry`}
          icon={Users}
          tileTone="teal"
          sparklinePoints={(clientsCount.count ?? 0) > 0 ? [0, clientsCount.count ?? 0] : undefined}
          mono
          href="/admin/clients"
        />
        <StatCard
          label="Rasio Penagihan"
          value={`${collectionPct}%`}
          trendLabel={collectionPct === 100 ? "Lunas" : `${collectionPct}%`}
          trendTone={collectionPct === 100 ? "positive" : collectionPct > 0 ? "neutral" : "warning"}
          sub={`dari ${formatIdr(totalInvoiceValue)}`}
          icon={Percent}
          tileTone="rose"
          sparklinePoints={collectionPct > 0 ? [0, collectionPct] : undefined}
          mono
          href="/admin/quotations"
        />
      </section>

      {/* Row 2 — 3 Bento Analytics Cards */}
      <div className="admin-bento-3">
        <section className="admin-card admin-bento-wide">
          <div className="admin-card-head">
            <h2>Ringkasan Pendapatan</h2>
            <span className="admin-muted">Kumulatif IDR</span>
          </div>
          <RevenueAreaChart points={revenuePoints} />
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Status Invoice</h2>
            <span className="admin-muted">{invoiceRows.length} total</span>
          </div>
          <InvoiceStatusBarChart bars={statusBarData} />
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Metode Pembayaran</h2>
            <span className="admin-muted">Midtrans</span>
          </div>
          <PaymentMethodDonutChart
            slices={donutSlices}
            totalLabel={String(paidRows.length)}
            totalSub="Transaksi"
          />
        </section>
      </div>

      {/* Row 3 — 3 Bento Operational Cards */}
      <div className="admin-bento-3">
        <section className="admin-card admin-bento-wide">
          <div className="admin-card-head">
            <h2>Transaksi Terbaru</h2>
            <Link href="/admin/transactions" className="admin-view-all">
              <span>Lihat Semua</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="Belum ada transaksi"
              description="Transaksi Midtrans akan tercatat otomatis saat pelanggan membayar invoice."
            />
          ) : (
            <>
              <div className="admin-table-wrap admin-table-desktop">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order / Invoice</th>
                      <th>Pelanggan</th>
                      <th>Metode</th>
                      <th className="is-num">Nominal</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTransactions.map((trx) => {
                      const clientName = trx.invoices?.clients?.name || "-";
                      return (
                        <tr key={trx.id}>
                          <td className="admin-mono admin-nowrap">
                            {trx.invoice_id ? (
                              <Link href={`/admin/invoices/${trx.invoice_id}`} className="admin-link">
                                {trx.invoices?.invoice_number || trx.order_id}
                              </Link>
                            ) : (
                              trx.order_id
                            )}
                          </td>
                          <td>
                            <span className="admin-user-cell">
                              <span className="admin-mini-avatar" aria-hidden="true">
                                {initialsFrom(clientName)}
                              </span>
                              <span>{clientName}</span>
                            </span>
                          </td>
                          <td className="admin-nowrap">{formatPaymentType(trx.payment_type)}</td>
                          <td className="admin-mono is-num">{formatIdr(trx.gross_amount_idr)}</td>
                          <td><StatusBadge status={trx.transaction_status} map={PAYMENT_STATUS_META} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="admin-mobile-cards">
                {recentTransactions.map((trx) => (
                  <article key={trx.id} className="admin-row-card">
                    <div className="admin-row-card-head">
                      <div className="admin-row-card-title">
                        {trx.invoice_id ? (
                          <Link href={`/admin/invoices/${trx.invoice_id}`} className="admin-link admin-mono">
                            {trx.invoices?.invoice_number || trx.order_id}
                          </Link>
                        ) : (
                          <span className="admin-mono">{trx.order_id}</span>
                        )}
                        <span className="admin-muted">{trx.invoices?.clients?.name || "-"}</span>
                      </div>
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
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Progres Quotation</h2>
            <Link href="/admin/quotations" className="admin-view-all">
              <span>Lihat Semua</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {quotationProgressRows.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="Belum ada quotation"
              description="Buat penawaran pertama untuk memantau progres pembayaran."
            />
          ) : (
            <ul className="admin-cat-list">
              {quotationProgressRows.map(({ qt, progress, color }) => (
                <li key={qt.id}>
                  <Link href={`/admin/quotations/${qt.id}`} className="admin-cat-item">
                    <div className="admin-cat-head">
                      <span
                        className="admin-feed-icon"
                        style={{ background: color }}
                        aria-hidden="true"
                      >
                        <FileSpreadsheet size={14} />
                      </span>
                      <div className="admin-cat-title">
                        <strong>{qt.project_name}</strong>
                        <span>{qt.quotation_number} · {qt.clients?.name || "-"}</span>
                      </div>
                    </div>
                    <div className="admin-cat-val">
                      <strong className="admin-mono">{formatIdr(progress.paidIdr)}</strong>
                      <span className="admin-mono">{progress.paymentPercentage}%</span>
                    </div>
                    <div className="admin-cat-bar" aria-hidden="true">
                      <i
                        style={{
                          width: `${progress.paymentPercentage}%`,
                          background: color,
                        }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Aktivitas Terbaru</h2>
            <Activity size={16} style={{ color: "var(--a-text-3)" }} aria-hidden="true" />
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Belum ada aktivitas"
              description="Aktivitas admin & webhook akan tercatat otomatis."
            />
          ) : (
            <ul className="admin-feed-list">
              {recentActivity.map((log) => {
                const meta = formatEventMeta(log.action);
                return (
                  <li key={log.id} className="admin-feed-item">
                    <span
                      className={`admin-feed-icon admin-feed-icon--${meta.tone}`}
                      aria-hidden="true"
                    >
                      <Activity size={14} />
                    </span>
                    <div className="admin-feed-body">
                      <strong>{meta.label}</strong>
                      <span>
                        {log.actor_email || "system"} · {formatDateTimeId(log.created_at)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Period Filter Disclosure */}
      <details className="admin-disclosure admin-header-filter" open={hasActiveFilter}>
        <summary>
          <span className="admin-disclosure-summary-left">
            <Calendar size={15} aria-hidden="true" />
            <span>Filter Periode Invoice{hasActiveFilter ? " (aktif)" : ""}</span>
          </span>
          <ChevronDown size={15} className="admin-disclosure-chevron" aria-hidden="true" />
        </summary>
        <div className="admin-disclosure-body">
          <form className="admin-toolbar" method="get" action="/admin" style={{ marginBottom: 0 }}>
            <input
              type="date"
              name="dateFrom"
              className="admin-input"
              defaultValue={dateFrom}
              aria-label="Dari tanggal"
            />
            <input
              type="date"
              name="dateTo"
              className="admin-input"
              defaultValue={dateTo}
              aria-label="Sampai tanggal"
            />
            <CustomSelect
              name="invoiceStatus"
              defaultValue={invStatusFilter}
              options={invoiceStatusOptions}
              ariaLabel="Status invoice"
            />
            <button type="submit" className="admin-btn admin-btn--primary">
              Terapkan
            </button>
            {hasActiveFilter && (
              <Link href="/admin" className="admin-btn admin-btn--secondary">
                Reset
              </Link>
            )}
          </form>
        </div>
      </details>
    </>
  );
}
