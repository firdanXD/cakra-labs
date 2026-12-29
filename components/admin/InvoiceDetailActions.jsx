"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Send,
} from "lucide-react";
import ConfirmDialog from "@/components/admin/ui/ConfirmDialog";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { formatIdr } from "@/lib/billing/format";

export default function InvoiceDetailActions({
  invoice,
  client,
  initialShareUrl = null,
}) {
  const router = useRouter();
  const [shareUrl, setShareUrl] = useState(initialShareUrl);
  const [whatsappUrl, setWhatsappUrl] = useState(() => {
    if (!initialShareUrl || !client?.phone) return null;
    const digits = String(client.phone).replace(/\D/g, "");
    if (!digits) return null;
    const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    const text = `Halo ${client.name}, berikut tautan invoice resmi ${invoice.invoice_number} dari Cakra Labs sebesar ${formatIdr(invoice.remaining_idr)}:\n\n${initialShareUrl}`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [feedback, setFeedback] = useState(null);

  async function sendInvoice(regenerateToken = false) {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/invoices/${invoice.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerateToken }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({ tone: "error", text: payload?.error?.message || "Gagal mengirim invoice." });
        return;
      }
      setShareUrl(payload.data.shareUrl);
      setWhatsappUrl(payload.data.whatsappUrl);
      setFeedback({
        tone: "success",
        text: `${regenerateToken ? "Tautan baru dibuat." : "Invoice berhasil diterbitkan."} ${payload.data.emailNotice}`,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setBusy(false);
    }
  }

  async function cancelInvoice() {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/invoices/${invoice.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({ tone: "error", text: payload?.error?.message || "Gagal membatalkan invoice." });
        return;
      }
      setShareUrl(null);
      setShowCancel(false);
      setCancelReason("");
      setFeedback({ tone: "success", text: "Invoice dibatalkan dan tautan pembayaran dinonaktifkan." });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ tone: "warning", text: "Salin tautan secara manual." });
    }
  }

  const canCancel =
    Number(invoice.paid_idr || 0) === 0 &&
    !["paid", "partially_paid", "cancelled"].includes(invoice.status);

  return (
    <section className="admin-card" style={{ display: "grid", gap: 14 }}>
      <div className="admin-card-head" style={{ marginBottom: 0 }}>
        <h2>Tindakan Invoice</h2>
      </div>

      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="admin-actions">
        {invoice.status === "draft" && (
          <button
            type="button"
            className="admin-btn admin-btn--accent"
            disabled={busy}
            onClick={() => sendInvoice(false)}
          >
            <Send size={15} aria-hidden="true" />
            <span>{busy ? "Memproses..." : "Terbitkan & Buat Tautan Pembayaran"}</span>
          </button>
        )}

        {["sent", "unpaid", "pending", "partially_paid", "overdue"].includes(invoice.status) && (
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            disabled={busy}
            onClick={() => sendInvoice(true)}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Buat Ulang Tautan</span>
          </button>
        )}

        <a
          href={`/api/admin/invoices/${invoice.id}/pdf`}
          className="admin-btn admin-btn--primary"
        >
          <Download size={15} aria-hidden="true" />
          <span>Unduh PDF (A4)</span>
        </a>

        {canCancel && (
          <button
            type="button"
            className="admin-btn admin-btn--danger-outline"
            disabled={busy}
            onClick={() => setShowCancel(true)}
          >
            <Ban size={15} aria-hidden="true" />
            <span>Batalkan Invoice</span>
          </button>
        )}
      </div>

      {shareUrl && (
        <div className="admin-share-box">
          <span className="admin-kpi-label">Tautan Invoice &amp; Pembayaran Pelanggan</span>
          <input
            type="text"
            className="admin-input admin-mono"
            readOnly
            value={shareUrl}
            aria-label="Tautan publik invoice"
            onFocus={(e) => e.target.select()}
          />
          <div className="admin-actions">
            <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={copyLink}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? "Tersalin!" : "Salin Tautan"}</span>
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn--secondary admin-btn--sm"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Buka Pratinjau</span>
            </a>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn--accent admin-btn--sm"
              >
                <MessageCircle size={14} aria-hidden="true" />
                <span>Kirim via WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showCancel}
        title={`Batalkan ${invoice.invoice_number}?`}
        description="Tautan pembayaran publik invoice ini akan langsung dinonaktifkan. Invoice yang sudah memiliki pembayaran terverifikasi tidak dapat dibatalkan."
        confirmLabel="Ya, Batalkan Invoice"
        tone="danger"
        busy={busy}
        reasonLabel="Alasan pembatalan (opsional)"
        reasonPlaceholder="Contoh: Revisi nominal atau perubahan jadwal termin."
        reasonValue={cancelReason}
        onReasonChange={setCancelReason}
        onConfirm={cancelInvoice}
        onClose={() => setShowCancel(false)}
      />
    </section>
  );
}
