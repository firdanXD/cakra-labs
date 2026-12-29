import Link from "next/link";
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "Belum ada data",
  description,
  actionLabel,
  actionHref,
  children,
}) {
  return (
    <div className="admin-empty">
      <span className="admin-empty-icon" aria-hidden="true">
        <Icon size={18} strokeWidth={1.9} />
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {children}
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="admin-btn admin-btn--secondary admin-btn--sm"
          style={{ marginTop: 4 }}
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
