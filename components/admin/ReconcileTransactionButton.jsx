"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export default function ReconcileTransactionButton({
  transactionId,
  orderId,
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleReconcile() {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/transactions/${transactionId}/reconcile`,
        { method: "POST" },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "danger",
          text:
            payload?.error?.message ||
            "Gagal menyinkronkan status dari Midtrans.",
        });
        return;
      }

      const data = payload.data || {};
      if (data.code === "PROCESSED") {
        setFeedback({
          tone: "success",
          text: `Sinkron: ${data.transaction_status} (invoice: ${data.invoice_status})`,
        });
        router.refresh();
      } else if (data.code === "RECONCILIATION_REQUIRED") {
        setFeedback({
          tone: "warning",
          text: "Perlu rekonsiliasi/refund (invoice tidak aktif).",
        });
        router.refresh();
      } else if (data.code === "DUPLICATE_IGNORED") {
        setFeedback({
          tone: "info",
          text: "Sudah tersinkronisasi.",
        });
      } else if (data.code === "DOWNGRADE_IGNORED") {
        setFeedback({
          tone: "info",
          text: `Status tetap ${data.transaction_status} (anti-downgrade).`,
        });
      } else if (data.code === "NOT_FOUND_IN_MIDTRANS") {
        setFeedback({
          tone: "warning",
          text: "Belum terbentuk di Midtrans.",
        });
      } else {
        setFeedback({
          tone: "info",
          text: data.code || "Selesai.",
        });
      }
    } catch {
      setFeedback({
        tone: "danger",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 4, justifyItems: "end" }}>
      <button
        type="button"
        className="admin-btn admin-btn--secondary admin-btn--sm"
        disabled={busy}
        onClick={handleReconcile}
        title={`Cek & sinkronkan status ${orderId} melalui Midtrans Status API`}
      >
        <RefreshCw
          size={13}
          className={busy ? "admin-spin" : undefined}
          aria-hidden="true"
        />
        <span>{busy ? "Menyinkronkan..." : "Sinkronkan Midtrans"}</span>
      </button>
      {feedback && (
        <span
          role="status"
          style={{
            fontSize: 11.5,
            lineHeight: 1.35,
            color:
              feedback.tone === "success"
                ? "var(--a-success-fg)"
                : feedback.tone === "danger"
                  ? "var(--a-danger-fg)"
                  : feedback.tone === "warning"
                    ? "var(--a-warning-fg)"
                    : "var(--a-text-3)",
          }}
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}
