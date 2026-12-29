import Link from "next/link";
import { Inbox, Search } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import PaginationBar from "@/components/admin/ui/PaginationBar";
import { requireAdmin } from "@/lib/auth/require-admin";
import { INQUIRY_STATUS_META, formatDateTimeId } from "@/lib/billing/format";
import { inquiryStatuses } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Inquiries",
};

const PAGE_SIZE = 20;

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

function buildInquiryFilterHref({ q, status }) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (status && status !== "all") sp.set("status", status);
  const qs = sp.toString();
  return qs ? `/admin/inquiries?${qs}` : "/admin/inquiries";
}

const QUICK_INQUIRY_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "new", label: "Baru" },
  { value: "reviewing", label: "Ditinjau" },
  { value: "quotation_draft", label: "Draft QT" },
  { value: "quotation_sent", label: "QT Terkirim" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

export default async function AdminInquiriesPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = sanitizeSearch(params?.q);
  const status = String(params?.status || "all");
  const page = Math.max(1, Number.parseInt(String(params?.page || "1"), 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("project_inquiries")
    .select(
      "id, inquiry_number, full_name, email, whatsapp, company_name, service_type, status, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q) {
    query = query.or(
      `inquiry_number.ilike.%${q}%,full_name.ilike.%${q}%,email.ilike.%${q}%,company_name.ilike.%${q}%,service_type.ilike.%${q}%`,
    );
  }
  if (status !== "all" && inquiryStatuses.includes(status)) {
    query = query.eq("status", status);
  }

  const { data: inquiries = [], count = 0 } = await query;
  const total = count ?? inquiries.length;

  const hasFilters = Boolean(q || status !== "all");

  return (
    <>
      <AdminPageHeader
        title="Inquiries"
        count={total}
        description={
          <>
            Permintaan penawaran dari formulir publik{" "}
            <code className="admin-mono">/request-quote</code>.
          </>
        }
      />

      <section className="admin-card">
        <form className="admin-toolbar" method="get" action="/admin/inquiries">
          <div className="admin-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              name="q"
              className="admin-input"
              placeholder="Cari nomor INQ, nama, email, bisnis, layanan..."
              defaultValue={q}
              aria-label="Cari inquiry"
            />
          </div>
          <CustomSelect
            name="status"
            defaultValue={status}
            ariaLabel="Filter status inquiry"
            options={[
              { value: "all", label: "Semua status" },
              ...Object.entries(INQUIRY_STATUS_META).map(([value, meta]) => ({
                value,
                label: meta.label,
              })),
            ]}
          />
          <button type="submit" className="admin-btn admin-btn--secondary">
            Filter
          </button>
          {hasFilters && (
            <Link href="/admin/inquiries" className="admin-btn admin-btn--ghost">
              Reset
            </Link>
          )}
        </form>

        {inquiries.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Belum ada inquiry yang cocok"
            description="Ubah filter pencarian atau bagikan tautan /request-quote kepada calon pelanggan."
          />
        ) : (
          <>
            <div className="admin-table-wrap admin-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nomor</th>
                    <th>Calon Klien</th>
                    <th>Layanan</th>
                    <th>Status</th>
                    <th>Masuk</th>
                    <th className="is-actions">Aksi</th>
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
                      <td>
                        <strong>{inq.full_name}</strong>
                        <div className="admin-muted">
                          {inq.company_name ? `${inq.company_name} · ` : ""}
                          {inq.email}
                        </div>
                      </td>
                      <td>{inq.service_type}</td>
                      <td><StatusBadge status={inq.status} map={INQUIRY_STATUS_META} /></td>
                      <td className="admin-muted">{formatDateTimeId(inq.created_at)}</td>
                      <td className="is-actions">
                        <Link
                          href={`/admin/inquiries/${inq.id}`}
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                        >
                          Tinjau
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-mobile-cards">
              {inquiries.map((inq) => (
                <article key={inq.id} className="admin-row-card">
                  <div className="admin-row-card-head">
                    <div className="admin-row-card-title">
                      <Link href={`/admin/inquiries/${inq.id}`} className="admin-link admin-mono">
                        {inq.inquiry_number}
                      </Link>
                      <span>{inq.full_name}</span>
                    </div>
                    <StatusBadge status={inq.status} map={INQUIRY_STATUS_META} />
                  </div>
                  <div className="admin-row-card-grid">
                    <div className="admin-row-card-kv">
                      <span>Layanan</span>
                      <strong>{inq.service_type}</strong>
                    </div>
                    <div className="admin-row-card-kv">
                      <span>Kontak</span>
                      <strong>{inq.email}</strong>
                    </div>
                  </div>
                  <div className="admin-row-card-foot">
                    <span className="admin-muted">{formatDateTimeId(inq.created_at)}</span>
                    <Link
                      href={`/admin/inquiries/${inq.id}`}
                      className="admin-btn admin-btn--secondary admin-btn--sm"
                    >
                      Tinjau
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <PaginationBar
          basePath="/admin/inquiries"
          params={{ q, status }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </section>
    </>
  );
}
