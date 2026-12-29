"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  tone = "primary",
  busy = false,
  reasonLabel,
  reasonValue,
  onReasonChange,
  reasonPlaceholder,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape" && !busy) onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose?.();
      }}
    >
      <div
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
      >
        <div className="admin-modal-head">
          <h2 id="admin-confirm-title">{title}</h2>
          <button
            type="button"
            className="admin-btn admin-btn--ghost admin-btn--icon"
            aria-label="Tutup dialog"
            disabled={busy}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {description && <p>{description}</p>}

        {reasonLabel && (
          <div className="admin-field">
            <label htmlFor="admin-confirm-reason">{reasonLabel}</label>
            <textarea
              id="admin-confirm-reason"
              className="admin-textarea"
              rows={3}
              placeholder={reasonPlaceholder}
              value={reasonValue || ""}
              disabled={busy}
              onChange={(e) => onReasonChange?.(e.target.value)}
            />
          </div>
        )}

        <div className="admin-modal-foot">
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            disabled={busy}
            onClick={onClose}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={
              tone === "danger"
                ? "admin-btn admin-btn--danger"
                : "admin-btn admin-btn--primary"
            }
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
