"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

const TONE_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  danger: XCircle,
  info: Info,
};

export default function ToastBanner({
  tone = "info",
  title,
  message,
  children,
  onClose,
}) {
  const normalizedTone = tone === "danger" ? "error" : tone;
  const Icon = TONE_ICONS[tone] || Info;
  const role = normalizedTone === "error" ? "alert" : "status";

  return (
    <div className={`admin-alert admin-alert--${normalizedTone}`} role={role}>
      <Icon size={17} strokeWidth={2.1} aria-hidden="true" />
      <div className="admin-alert-body">
        {title && <strong>{title} </strong>}
        {message || children}
      </div>
      {onClose && (
        <button
          type="button"
          className="admin-alert-close"
          aria-label="Tutup pesan"
          onClick={onClose}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
