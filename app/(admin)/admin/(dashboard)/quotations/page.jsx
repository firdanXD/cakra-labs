import Link from "next/link";
import { Bell, ChevronDown, Download, FileSpreadsheet, Plus, Search } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import PaginationBar from "@/components/admin/ui/PaginationBar";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  QUOTATION_PAYMENT_STATUS_META,
  QUOTATION_STATUS_META,
  formatDateId,
  formatIdr,
} from "@/lib/billing/format";
import { calculateQuotationPaymentProgress } from "@/lib/billing/invoice-logic";
import { quotationStatuses } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Quotations",
};

const PAGE_SIZE = 20;

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

function buildQuotationFilterHref({ q, status, dateFrom, dateTo }) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (status && status !== "all") sp.set("status", status);
  if (dateFrom) sp.set("dateFrom", dateFrom);
  if (dateTo) sp.set("dateTo", dateTo);
  const qs = sp.toString();
  return qs ? `/admin/quotations?${qs}` : "/admin/quotations";
}

const QUICK_STATUS_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Terkirim" },
  { value: "approved", label: "Disetujui" },
  { value: "converted", label: "Dikonversi" },
  { value: "rejected", label: "Ditolak" },
  { value: "expired", label: "Kedaluwarsa" },
];

export default async function AdminQuotationsPage({ searchParams }) {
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
    .from("quotations")
    .select(
      "id, quotation_number, project_name, total_idr, status, quotation_date, valid_until, payment_scheme, dp_percentage, created_at, clients(name, company_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q) {
    if (matchingClientIds.length > 0) {
      query = query.or(
        `quotation_number.ilike.%${q}%,project_name.ilike.%${q}%,client_id.in.(${matchingClientIds.join(",")})`,
      );
    } else {
      query = query.or(
        `quotation_number.ilike.%${q}%,project_name.ilike.%${q}%`,
      );
    }
  }
  if (status !== "all" && quotationStatuses.includes(status)) {
    query = query.eq("status", status);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    query = query.gte("quotation_date", dateFrom);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    query = query.lte("quotation_date", dateTo);
  }

  const [quotationsRes, notificationsRes] = await Promise.all([
    query,
    supabase
      .from("admin_notifications")
      .select("id, title, message, entity_id, created_at")
      .in("type", ["quotation_approved", "quotation_rejected"])
      .eq("is_read", false)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const quotations = quotationsRes.data || [];
  const total = quotationsRes.count ?? quotations.length;
  const unreadAlerts = notificationsRes.data || [];

  const quotationIds = quotations.map((item) => item.id);
  const invoicesByQuotation = new Map();
  const txByInvoice = new Map();

  if (quotationIds.length > 0) {
    const { data: invData } = await supabase
      .from("invoices")
      .select("id, quotation_id, total_idr, paid_idr, status")
      .in("quotation_id", quotationIds);
    const linkedInvoices = invData || [];
    for (const inv of linkedInvoices) {
      const list = invoicesByQuotation.get(inv.quotation_id) || [];
      list.push(inv);
      invoicesByQuotation.set(inv.quotation_id, list);
    }

    if (linkedInvoices.length > 0) {
      const { data: txData } = await supabase
        .from("payment_transactions")
        .select(
          "invoice_id, gross_amount_idr, refunded_amount_idr, transaction_status, fraud_status",
        )
        .in(
          "invoice_id",
          linkedInvoices.map((inv) => inv.id),
        );
      for (const tx of txData || []) {
        const list = txByInvoice.get(tx.invoice_id) || [];
        list.push(tx);
        txByInvoice.set(tx.invoice_id, list);
      }
    }
  }

  const progressByQuotation = new Map();
  for (const item of quotations) {
    const qInvoices = invoicesByQuotation.get(item.id) || [];
    const qTransactions = qInvoices.flatMap(
      (inv) => txByInvoice.get(inv.id) || [],
    );
    progressByQuotation.set(
      item.id,
      calculateQuotationPaymentProgress({
        quotation: item,
        invoices: qInvoices,
        transactions: qTransactions,
      }),
    );
  }

  const hasFilters = Boolean(q || status !== "all" || dateFrom || dateTo);

  return (
    <>
      <AdminPageHeader
        title="Quotations"
        count={total}
        description="Susun, kirim, pantau persetujuan, dan pantau progres pembayaran penawaran resmi dalam Rupiah (IDR)."
        actions={
          <Link href="/admin/quotations/new" className="admin-btn admin-btn--primary">
            <Plus size={16} aria-hidden="true" />
            <span>Buat Quotation</span>
          </Link>
        }
      />

      {unreadAlerts.length > 0 && (
        <details className="admin-disclosure admin-disclosure--info">
          <summary>
            <span className="admin-disclosure-summary-left">
              <Bell size={16} aria-hidden="true" />
              <span>{unreadAlerts.length} respons pelanggan terbaru pada quotation</span>
            </span>
            <ChevronDown size={16} className="admin-disclosure-chevron" aria-hidden="true" />
          </summary>
          <div className="admin-disclosure-body">
            <ul className="admin-list" style={{ marginTop: 0 }}>
              {unreadAlerts.map((n) => (
                <li key={n.id}>
                  {n.entity_id ? (
                    <Link href={`/admin/quotations/${n.entity_id}`} className="admin-link">
                      {n.title}
                    </Link>
                  ) : (
                    <strong>{n.title}</strong>
                  )}{" "}
                  — {n.message}
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      <section className="admin-card">
        <form className="admin-toolbar" method="get" action="/admin/quotations">
          <div className="admin-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              name="q"
              className="admin-input"
              placeholder="Cari nomor QT, pelanggan, atau nama proyek..."
              defaultValue={q}
              aria-label="Cari quotation"
            />
          </div>
          <CustomSelect
            name="status"
            defaultValue={status}
            ariaLabel="Filter status quotation"
            options={[
              { value: "all", label: "Semua status" },
              ...Object.entries(QUOTATION_STATUS_META).map(([value, meta]) => ({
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
            <Link href="/admin/quotations" className="admin-btn admin-btn--ghost">
              Reset
            </Link>
          )}
        </form>

        {quotations.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="Belum ada quotation"
            description="Klik Buat Quotation untuk menyusun penawaran harga baru bagi pelanggan."
            actionLabel="Buat Quotation"
            actionHref="/admin/quotations/new"
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nomor</th>
                    <th>Pelanggan &amp; Proyek</th>
                    <th className="is-num">Total (IDR)</th>
                    <th>Progres Pembayaran</th>
                    <th>Berlaku</th>
                    <th>Status</th>
                    <th className="is-actions">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((item) => {
                    const progress = progressByQuotation.get(item.id);
                    return (
                      <tr key={item.id}>
                        <td className="admin-mono admin-nowrap">
                          <Link href={`/admin/quotations/${item.id}`} className="admin-link">
                            {item.quotation_number}
                          </Link>
                        </td>
                        <td>
                          <strong>{item.clients?.name || "-"}</strong>
                          <div className="admin-muted">{item.project_name}</div>
                        </td>
                        <td className="admin-mono is-num">{formatIdr(item.total_idr)}</td>
                        <td>
                          {progress && (
                            <div style={{ display: "grid", gap: 4, justifyItems: "start" }}>
                              <StatusBadge
                                status={progress.paymentStatus}
                                map={QUOTATION_PAYMENT_STATUS_META}
                              />
                              <span className="admin-muted admin-mono">
                                {formatIdr(progress.paidIdr)} ({progress.paymentPercentage}%)
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="admin-muted">
                          {item.valid_until ? formatDateId(item.valid_until) : "-"}
                        </td>
                        <td>
                          <StatusBadge status={item.status} map={QUOTATION_STATUS_META} />
                        </td>
                        <td className="is-actions">
                          <div className="admin-actions" style={{ justifyContent: "flex-end", gap: 6 }}>
                            <Link
                              href={`/admin/quotations/${item.id}`}
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                            >
                              Detail
                            </Link>
                            <a
                              href={`/api/admin/quotations/${item.id}/pdf`}
                              className="admin-btn admin-btn--secondary admin-btn--icon"
                              title="Unduh PDF A4"
                              aria-label={`Unduh PDF ${item.quotation_number}`}
                            >
                              <Download size={14} />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {quotations.map((item) => {
                const progress = progressByQuotation.get(item.id);
                return (
                  <article key={item.id} className="admin-row-card">
                    <div className="admin-row-card-head">
                      <div className="admin-row-card-title">
                        <Link href={`/admin/quotations/${item.id}`} className="admin-link admin-mono">
                          {item.quotation_number}
                        </Link>
                        <span>{item.clients?.name || "-"}</span>
                      </div>
                      <StatusBadge status={item.status} map={QUOTATION_STATUS_META} />
                    </div>
                    <div className="admin-muted">{item.project_name}</div>
                    <div className="admin-row-card-grid">
                      <div className="admin-row-card-kv">
                        <span>Total</span>
                        <strong className="admin-mono">{formatIdr(item.total_idr)}</strong>
                      </div>
                      <div className="admin-row-card-kv">
                        <span>Diterima</span>
                        <strong className="admin-mono">
                          {progress ? `${formatIdr(progress.paidIdr)} (${progress.paymentPercentage}%)` : "-"}
                        </strong>
                      </div>
                    </div>
                    {progress && (
                      <div>
                        <StatusBadge
                          status={progress.paymentStatus}
                          map={QUOTATION_PAYMENT_STATUS_META}
                        />
                      </div>
                    )}
                    <div className="admin-row-card-foot">
                      <span className="admin-muted">
                        Berlaku {item.valid_until ? formatDateId(item.valid_until) : "-"}
                      </span>
                      <div className="admin-actions" style={{ gap: 6 }}>
                        <Link
                          href={`/admin/quotations/${item.id}`}
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                        >
                          Detail
                        </Link>
                        <a
                          href={`/api/admin/quotations/${item.id}/pdf`}
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                        >
                          <Download size={13} aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        <PaginationBar
          basePath="/admin/quotations"
          params={{ q, status, dateFrom, dateTo }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </section>
    </>
  );
}
