import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

function buildHref(basePath, params, page) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== "" && v !== "all") {
      sp.set(k, String(v));
    }
  }
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default function PaginationBar({
  basePath,
  params = {},
  page = 1,
  pageSize = 20,
  total = 0,
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <nav className="admin-pagination" aria-label="Navigasi halaman">
      <span>
        Menampilkan <strong className="admin-mono">{start}–{end}</strong> dari{" "}
        <strong className="admin-mono">{total}</strong> data
      </span>
      <div className="admin-actions">
        {page > 1 ? (
          <Link
            href={buildHref(basePath, params, page - 1)}
            className="admin-btn admin-btn--secondary admin-btn--sm"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Sebelumnya</span>
          </Link>
        ) : (
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            disabled
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>
        )}
        <span className="admin-mono" style={{ fontSize: 12.5 }}>
          {page} / {totalPages}
        </span>
        {page < totalPages ? (
          <Link
            href={buildHref(basePath, params, page + 1)}
            className="admin-btn admin-btn--secondary admin-btn--sm"
          >
            <span>Berikutnya</span>
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            disabled
          >
            <span>Berikutnya</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </nav>
  );
}
