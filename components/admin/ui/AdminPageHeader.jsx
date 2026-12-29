import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AdminPageHeader({
  title,
  count,
  description,
  backHref,
  backLabel = "Kembali",
  monoTitle = false,
  meta,
  actions,
}) {
  const hasCount = typeof count === "number" && Number.isFinite(count);
  return (
    <header className="admin-page-head">
      <div className="admin-page-head-main">
        {backHref && (
          <Link href={backHref} className="admin-back-link">
            <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        )}
        <div className="admin-title-row">
          <h1 className={monoTitle ? "admin-mono" : undefined}>{title}</h1>
          {hasCount && (
            <span className="admin-count-pill" aria-label={`Total ${count} data`}>
              {count}
            </span>
          )}
        </div>
        {description && <p>{description}</p>}
        {meta && <div className="admin-page-head-meta">{meta}</div>}
      </div>
      {actions && <div className="admin-actions">{actions}</div>}
    </header>
  );
}
