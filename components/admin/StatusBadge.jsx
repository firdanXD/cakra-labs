import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock,
  Info,
  XCircle,
} from "lucide-react";

const TONE_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
  neutral: CircleDot,
};

const STATUS_ICONS = {
  pending: Clock,
  awaiting_payment: Clock,
};

export default function StatusBadge({ status, map }) {
  const meta = map?.[status] || { label: status || "-", tone: "neutral" };
  const Icon = STATUS_ICONS[status] || TONE_ICONS[meta.tone] || CircleDot;
  return (
    <span className={`admin-badge admin-badge--${meta.tone}`}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
