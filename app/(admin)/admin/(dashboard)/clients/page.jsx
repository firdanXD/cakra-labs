import Link from "next/link";
import { Search, Users } from "lucide-react";
import AddClientModalButton from "@/components/admin/AddClientModalButton";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import PaginationBar from "@/components/admin/ui/PaginationBar";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatDateId } from "@/lib/billing/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clients",
};

const PAGE_SIZE = 20;

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

function buildClientFilterHref({ q, hasCompany }) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (hasCompany && hasCompany !== "all") sp.set("hasCompany", hasCompany);
  const qs = sp.toString();
  return qs ? `/admin/clients?${qs}` : "/admin/clients";
}

const QUICK_CLIENT_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "yes", label: "Perusahaan" },
  { value: "no", label: "Individu" },
];

export default async function AdminClientsPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = sanitizeSearch(params?.q);
  const hasCompany = String(params?.hasCompany || "all");
  const page = Math.max(1, Number.parseInt(String(params?.page || "1"), 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("clients")
    .select("id, name, company_name, email, phone, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q) {
    query = query.or(
      `name.ilike.%${q}%,company_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`,
    );
  }
  if (hasCompany === "yes") {
    query = query.not("company_name", "is", null).neq("company_name", "");
  } else if (hasCompany === "no") {
    query = query.or("company_name.is.null,company_name.eq.");
  }

  const { data: clients = [], count = 0 } = await query;
  const total = count ?? clients.length;

  const hasFilters = Boolean(q || hasCompany !== "all");

  return (
    <>
      <AdminPageHeader
        title="Clients"
        count={total}
        description="Kelola data pelanggan beserta riwayat inquiry, quotation, dan invoice."
        actions={<AddClientModalButton />}
      />

      <section className="admin-card">
        <form className="admin-toolbar" method="get" action="/admin/clients">
            <div className="admin-search-wrap">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                name="q"
                className="admin-input"
                placeholder="Cari nama, bisnis, email, telepon..."
                defaultValue={q}
                aria-label="Cari pelanggan"
              />
            </div>
            <CustomSelect
              name="hasCompany"
              defaultValue={hasCompany}
              ariaLabel="Filter tipe pelanggan"
              options={[
                { value: "all", label: "Semua tipe" },
                { value: "yes", label: "Memiliki perusahaan" },
                { value: "no", label: "Individu / tanpa bisnis" },
              ]}
            />
            <button type="submit" className="admin-btn admin-btn--secondary">
              Filter
            </button>
            {hasFilters && (
              <Link href="/admin/clients" className="admin-btn admin-btn--ghost">
                Reset
              </Link>
            )}
          </form>

          {clients.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Belum ada pelanggan"
              description="Tambahkan pelanggan baru melalui formulir di samping atau hubungkan dari halaman inquiry."
            />
          ) : (
            <>
              <div className="admin-table-wrap admin-table-desktop">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Kontak</th>
                      <th>Terdaftar</th>
                      <th className="is-actions">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((client) => (
                      <tr key={client.id}>
                        <td>
                          <strong>{client.name}</strong>
                          {client.company_name && (
                            <div className="admin-muted">{client.company_name}</div>
                          )}
                        </td>
                        <td>
                          <div>{client.email || "-"}</div>
                          <div className="admin-muted admin-mono">{client.phone || "-"}</div>
                        </td>
                        <td className="admin-muted">{formatDateId(client.created_at)}</td>
                        <td className="is-actions">
                          <Link
                            href={`/admin/clients/${client.id}`}
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                          >
                            Detail
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-mobile-cards">
                {clients.map((client) => (
                  <article key={client.id} className="admin-row-card">
                    <div className="admin-row-card-head">
                      <div className="admin-row-card-title">
                        <strong>{client.name}</strong>
                        <span className="admin-muted">
                          {client.company_name || "Pelanggan individu"}
                        </span>
                      </div>
                    </div>
                    <div className="admin-row-card-grid">
                      <div className="admin-row-card-kv">
                        <span>Email</span>
                        <strong>{client.email || "-"}</strong>
                      </div>
                      <div className="admin-row-card-kv">
                        <span>Telepon / WA</span>
                        <strong className="admin-mono">{client.phone || "-"}</strong>
                      </div>
                    </div>
                    <div className="admin-row-card-foot">
                      <span className="admin-muted">
                        Terdaftar {formatDateId(client.created_at)}
                      </span>
                      <Link
                        href={`/admin/clients/${client.id}`}
                        className="admin-btn admin-btn--secondary admin-btn--sm"
                      >
                        Detail
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <PaginationBar
            basePath="/admin/clients"
            params={{ q, hasCompany }}
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
          />
      </section>
    </>
  );
}
