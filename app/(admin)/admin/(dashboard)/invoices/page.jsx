import Link from "next/link";
import { Clock, Download, Plus, Receipt, Search, Wallet } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import PaginationBar from "@/components/admin/ui/PaginationBar";
import StatCard from "@/components/admin/ui/StatCard";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INVOICE_STATUS_META,
  INVOICE_TYPE_LABEL,
  formatDateId,
  formatIdr,
} from "@/lib/billing/format";
import { invoiceStatuses } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Invoices",
};

const PAGE_SIZE = 20;

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

function buildInvoiceFilterHref({ q, status, dateFrom, dateTo }) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (status && status !== "all") sp.set("status", status);
  if (dateFrom) sp.set("dateFrom", dateFrom);
  if (dateTo) sp.set("dateTo", dateTo);
  const qs = sp.toString();
  return qs ? `/admin/invoices?${qs}` : "/admin/invoices";
}

const QUICK_INVOICE_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Terkirim" },
  { value: "unpaid", label: "Belum Dibayar" },
  { value: "partially_paid", label: "Dibayar Sebagian" },
  { value: "paid", label: "Lunas" },
  { value: "overdue", label: "Jatuh Tempo" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default async function AdminInvoicesPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = sanitizeSearch(params?.q);
  const status = String(params?.status || "all");
  const dateFrom = String(params?.dateFrom || "");
  const dateTo = String(params?.dateTo || "");
  const page = Math.max(1, Number.parseInt(String(params?.page || "1"), 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let matchingClientIds = [];
  if (q) {
    const { data: clients } = await supabase
      .from("clients")
      .select("id")
      .or(`name.ilike.%${q}%,company_name.ilike.%${q}%`)
      .limit(100);
    matchingClientIds = (clients || []).map((c) => c.id);
  }

  let query = supabase
    .from("invoices")
    .select(
      "id, invoice_number, project_name, invoice_type, milestone_label, invoice_date, due_date, total_idr, paid_idr, remaining_idr, status, clients(name, company_name), quotations(quotation_number)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q) {
    if (matchingClientIds.length > 0) {
      query = query.or(
        `invoice_number.ilike.%${q}%,project_name.ilike.%${q}%,client_id.in.(${matchingClientIds.join(",")})`,
      );
    } else {
      query = query.or(`invoice_number.ilike.%${q}%,project_name.ilike.%${q}%`);
    }
  }
  if (status !== "all" && invoiceStatuses.includes(status)) {
    query = query.eq("status", status);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    query = query.gte("invoice_date", dateFrom);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    query = query.lte("invoice_date", dateTo);
  }

  const { data: invoices = [], count = 0 } = await query;
  const total = count ?? invoices.length;

  const totalValue = invoices.reduce((s, i) => s + Number(i.total_idr || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_idr || 0), 0);
  const totalUnpaid = invoices
    .filter((i) => !["cancelled", "expired", "draft"].includes(i.status))
    .reduce((s, i) => s + Number(i.remaining_idr || 0), 0);

  // Build cumulative chronological sparklines (oldest -> newest) so curves trend upward
  const chronological = [...invoices].reverse();
  const cumTotal = [0];
  const cumPaid = [0];
  const cumUnpaid = [0];
  let runT = 0;
  let runP = 0;
  let runU = 0;
  for (const inv of chronological) {
    runT += Number(inv.total_idr || 0);
    runP += Number(inv.paid_idr || 0);
    if (!["cancelled", "expired", "draft"].includes(inv.status)) {
      runU += Number(inv.remaining_idr || 0);
    }
    cumTotal.push(runT);
    cumPaid.push(runP);
    cumUnpaid.push(runU);
  }

  const hasFilters = Boolean(q || status !== "all" || dateFrom || dateTo);

  return (
    <>
      <AdminPageHeader
        title="Invoices"
        count={total}
        description="Kelola tagihan Full Payment, DP, dan Termin yang terintegrasi dengan Midtrans Snap."
        actions={
          <Link href="/admin/invoices/new" className="admin-btn admin-btn--primary">
            <Plus size={16} aria-hidden="true" />
            <span>Buat Invoice</span>
          </Link>
        }
      />

      <section className="admin-kpi-grid--3" aria-label="Ringkasan invoice">
        <StatCard
          label="Nilai Invoice (Halaman)"
          value={formatIdr(totalValue)}
          trendLabel={`${invoices.length} invoice`}
          trendTone="neutral"
          sub="Total nilai tagihan"
          icon={Receipt}
          tileTone="blue"
          sparklinePoints={totalValue > 0 ? cumTotal : undefined}
          mono
        />
        <StatCard
          label="Pembayaran Diterima"
          value={formatIdr(totalPaid)}
          trendLabel={totalValue > 0 ? `${Math.round((totalPaid / totalValue) * 100)}%` : "0%"}
          trendTone="positive"
          sub="Terverifikasi Midtrans"
          icon={Wallet}
          tileTone="teal"
          sparklinePoints={totalPaid > 0 ? cumPaid : undefined}
          mono
        />
        <StatCard
          label="Sisa Belum Dibayar"
          value={formatIdr(totalUnpaid)}
          trendLabel={totalUnpaid > 0 ? "Tertunda" : "Lunas"}
          trendTone={totalUnpaid > 0 ? "warning" : "positive"}
          sub="Tagihan aktif tersisa"
          icon={Clock}
          tileTone="rose"
          sparklinePoints={totalUnpaid > 0 ? cumUnpaid : undefined}
          mono
        />
      </section>

      <section className="admin-card">
        <form className="admin-toolbar" method="get" action="/admin/invoices">
          <div className="admin-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              name="q"
              className="admin-input"
              placeholder="Cari nomor INV, klien, atau proyek..."
              defaultValue={q}
              aria-label="Cari invoice"
            />
          </div>
          <CustomSelect
            name="status"
            defaultValue={status}
            ariaLabel="Filter status invoice"
            options={[
              { value: "all", label: "Semua status" },
              ...Object.entries(INVOICE_STATUS_META).map(([value, meta]) => ({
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
            <Link href="/admin/invoices" className="admin-btn admin-btn--ghost">
              Reset
            </Link>
          )}
        </form>

        {invoices.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Belum ada invoice"
            description="Buat invoice dari quotation yang sudah disetujui pelanggan."
            actionLabel="Buat Invoice"
            actionHref="/admin/invoices/new"
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nomor</th>
                    <th>Klien &amp; Proyek</th>
                    <th>Jenis</th>
                    <th className="is-num">Total</th>
                    <th className="is-num">Diterima</th>
                    <th className="is-num">Sisa</th>
                    <th>Jatuh Tempo</th>
                    <th>Status</th>
                    <th className="is-actions">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="admin-mono admin-nowrap">
                        <Link href={`/admin/invoices/${inv.id}`} className="admin-link">
                          {inv.invoice_number}
                        </Link>
                        {inv.quotations?.quotation_number && (
                          <div className="admin-muted">{inv.quotations.quotation_number}</div>
                        )}
                      </td>
                      <td>
                        <strong>{inv.clients?.name || "-"}</strong>
                        <div className="admin-muted">{inv.project_name}</div>
                      </td>
                      <td>{inv.milestone_label || INVOICE_TYPE_LABEL[inv.invoice_type] || inv.invoice_type}</td>
                      <td className="admin-mono is-num">{formatIdr(inv.total_idr)}</td>
                      <td className="admin-mono is-num">{formatIdr(inv.paid_idr)}</td>
                      <td className="admin-mono is-num">{formatIdr(inv.remaining_idr)}</td>
                      <td className="admin-muted">{inv.due_date ? formatDateId(inv.due_date) : "-"}</td>
                      <td><StatusBadge status={inv.status} map={INVOICE_STATUS_META} /></td>
                      <td className="is-actions">
                        <div className="admin-actions" style={{ justifyContent: "flex-end", gap: 6 }}>
                          <Link
                            href={`/admin/invoices/${inv.id}`}
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                          >
                            Detail
                          </Link>
                          <a
                            href={`/api/admin/invoices/${inv.id}/pdf`}
                            className="admin-btn admin-btn--secondary admin-btn--icon"
                            title="Unduh PDF A4"
                            aria-label={`Unduh PDF ${inv.invoice_number}`}
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {invoices.map((inv) => (
                <article key={inv.id} className="admin-row-card">
                  <div className="admin-row-card-head">
                    <div className="admin-row-card-title">
                      <Link href={`/admin/invoices/${inv.id}`} className="admin-link admin-mono">
                        {inv.invoice_number}
                      </Link>
                      <span>{inv.clients?.name || "-"}</span>
                    </div>
                    <StatusBadge status={inv.status} map={INVOICE_STATUS_META} />
                  </div>
                  <div className="admin-muted">
                    {inv.project_name} · {inv.milestone_label || INVOICE_TYPE_LABEL[inv.invoice_type] || inv.invoice_type}
                  </div>
                  <div className="admin-row-card-grid">
                    <div className="admin-row-card-kv">
                      <span>Total</span>
                      <strong className="admin-mono">{formatIdr(inv.total_idr)}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Diterima</span>
                      <strong className="admin-mono">{formatIdr(inv.paid_idr)}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Sisa</span>
                      <strong className="admin-mono">{formatIdr(inv.remaining_idr)}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Jatuh Tempo</span>
                      <strong>{inv.due_date ? formatDateId(inv.due_date) : "-"}</strong>
                    </div>
                  </div>
                  <div className="admin-row-card-foot">
                    <span className="admin-muted admin-mono">
                      {inv.quotations?.quotation_number || "-"}
                    </span>
                    <div className="admin-actions" style={{ gap: 6 }}>
                      <Link
                        href={`/admin/invoices/${inv.id}`}
                        className="admin-btn admin-btn--secondary admin-btn--sm"
                      >
                        Detail
                      </Link>
                      <a
                        href={`/api/admin/invoices/${inv.id}/pdf`}
                        className="admin-btn admin-btn--secondary admin-btn--sm"
                      >
                        <Download size={13} aria-hidden="true" />
                        <span>PDF</span>
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <PaginationBar
          basePath="/admin/invoices"
          params={{ q, status, dateFrom, dateTo }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </section>
    </>
  );
}
