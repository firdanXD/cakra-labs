"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  FilePlus2,
  MessageCircle,
  RefreshCw,
  Send,
} from "lucide-react";
import ConfirmDialog from "@/components/admin/ui/ConfirmDialog";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { formatIdr } from "@/lib/billing/format";

export default function QuotationDetailActions({
  quotation,
  client,
  initialShareUrl = null,
  paymentProgress = null,
}) {
  const router = useRouter();
  const [shareUrl, setShareUrl] = useState(initialShareUrl);
  const [whatsappUrl, setWhatsappUrl] = useState(() => {
    if (!initialShareUrl || !client?.phone) return null;
    const digits = String(client.phone).replace(/\D/g, "");
    if (!digits) return null;
    const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    const text = `Halo ${client.name}, berikut tautan quotation ${quotation.quotation_number} dari Cakra Labs untuk proyek "${quotation.project_name}" (${formatIdr(quotation.total_idr)}):\n\n${initialShareUrl}`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function sendQuotation(regenerateToken = false) {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/quotations/${quotation.id}/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regenerateToken }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal mengirim quotation.",
        });
        return;
      }

      setShareUrl(payload.data.shareUrl);
      setWhatsappUrl(payload.data.whatsappUrl);
      setFeedback({
        tone: "success",
        text: `${regenerateToken ? "Tautan baru dibuat." : "Quotation siap dibagikan."} ${payload.data.emailNotice}`,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setBusy(false);
    }
  }

  async function duplicateQuotation() {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/quotations/${quotation.id}/duplicate`,
        { method: "POST" },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal menduplikasi quotation.",
        });
        return;
      }
      router.push(`/admin/quotations/${payload.data.quotation.id}`);
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setBusy(false);
    }
  }

  async function cancelQuotation() {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/quotations/${quotation.id}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: cancelReason }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal membatalkan quotation.",
        });
        return;
      }
      setShareUrl(null);
      setShowCancel(false);
      setCancelReason("");
      setFeedback({
        tone: "success",
        text: "Quotation berhasil dibatalkan dan tautan publik dinonaktifkan.",
      });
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
      setFeedback({
        tone: "warning",
        text: "Gagal menyalin otomatis. Silakan salin tautan secara manual.",
      });
    }
  }

  const canCancel = ["draft", "sent", "viewed"].includes(quotation.status);

  return (
    <section className="admin-card" style={{ display: "grid", gap: 14 }}>
      <div className="admin-card-head" style={{ marginBottom: 0 }}>
        <h2>Tindakan Quotation</h2>
      </div>

      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      )}

      {["approved", "converted"].includes(quotation.status) &&
        (paymentProgress?.isFullyPaid ? (
          <ToastBanner
            tone="success"
            title="Quotation Lunas."
          >
            Seluruh nilai quotation sebesar{" "}
            <strong className="admin-mono">
              {formatIdr(paymentProgress.quotationTotalIdr)}
            </strong>{" "}
            telah dibayar dan terverifikasi melalui transaksi Midtrans.
          </ToastBanner>
        ) : (
          <ToastBanner
            tone="success"
            title={
              quotation.status === "converted"
                ? "Quotation sudah memiliki invoice."
                : "Quotation disetujui."
            }
          >
            {quotation.approved_by_name ? `Oleh ${quotation.approved_by_name}. ` : ""}
            {paymentProgress && paymentProgress.uninvoicedIdr > 0
              ? `Sisa yang dapat ditagihkan: ${formatIdr(paymentProgress.uninvoicedIdr)}.`
              : "Seluruh nilai quotation sudah ditagihkan melalui invoice aktif."}
          </ToastBanner>
        ))}

      <div className="admin-actions">
        {["approved", "converted"].includes(quotation.status) &&
          (!paymentProgress || paymentProgress.uninvoicedIdr > 0) && (
            <Link
              href={`/admin/invoices/new?quotationId=${quotation.id}`}
              className="admin-btn admin-btn--accent"
            >
              <FilePlus2 size={16} aria-hidden="true" />
              <span>Buat Invoice dari Quotation</span>
            </Link>
          )}

        {quotation.status === "draft" && (
          <button
            type="button"
            className="admin-btn admin-btn--accent"
            disabled={busy}
            onClick={() => sendQuotation(false)}
          >
            <Send size={15} aria-hidden="true" />
            <span>{busy ? "Memproses..." : "Kirim Quotation & Buat Tautan"}</span>
          </button>
        )}

        {["sent", "viewed"].includes(quotation.status) && (
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            disabled={busy}
            onClick={() => sendQuotation(true)}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Buat Ulang Tautan</span>
          </button>
        )}

        <a
          href={`/api/admin/quotations/${quotation.id}/pdf`}
          className="admin-btn admin-btn--primary"
        >
          <Download size={15} aria-hidden="true" />
          <span>Unduh PDF (A4)</span>
        </a>

        <button
          type="button"
          className="admin-btn admin-btn--secondary"
          disabled={busy}
          onClick={duplicateQuotation}
        >
          <CopyPlus size={15} aria-hidden="true" />
          <span>Duplikasi</span>
        </button>

        {canCancel && (
          <button
            type="button"
            className="admin-btn admin-btn--danger-outline"
            disabled={busy}
            onClick={() => setShowCancel(true)}
          >
            <Ban size={15} aria-hidden="true" />
            <span>Batalkan Quotation</span>
          </button>
        )}
      </div>

      {shareUrl && (
        <div className="admin-share-box">
          <span className="admin-kpi-label">Tautan Publik Pelanggan</span>
          <input
            type="text"
            className="admin-input admin-mono"
            readOnly
            value={shareUrl}
            aria-label="Tautan publik quotation"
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
        title={`Batalkan ${quotation.quotation_number}?`}
        description="Tindakan ini akan menonaktifkan tautan publik quotation sehingga pelanggan tidak lagi dapat menyetujui atau menolaknya."
        confirmLabel="Ya, Batalkan Quotation"
        tone="danger"
        busy={busy}
        reasonLabel="Alasan pembatalan (opsional)"
        reasonPlaceholder="Contoh: Revisi ruang lingkup atau perubahan jadwal proyek."
        reasonValue={cancelReason}
        onReasonChange={setCancelReason}
        onConfirm={cancelQuotation}
        onClose={() => setShowCancel(false)}
      />
    </section>
  );
}
