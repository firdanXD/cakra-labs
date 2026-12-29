"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTimeId } from "@/lib/billing/format";

export default function QuotationPublicActions({ token, quotation }) {
  const router = useRouter();
  const [panel, setPanel] = useState(null); // "approve" | "reject" | null
  const [approvedByName, setApprovedByName] = useState("");
  const [rejectedReason, setRejectedReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const canRespond =
    !result && ["sent", "viewed"].includes(quotation.status);

  async function submitDecision(decision) {
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/quotations/${token}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          approvedByName: decision === "approve" ? approvedByName : "",
          rejectedReason: decision === "reject" ? rejectedReason : "",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setError(
          payload?.error?.message || "Gagal memproses keputusan Anda.",
        );
        return;
      }

      setResult(payload.data);
      setPanel(null);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="doc-actions no-print">
      <div className="doc-toolbar">
        <div className="doc-toolbar-group">
          <a
            href={`/api/quotations/${token}/pdf`}
            className="doc-btn doc-btn--primary"
          >
            Unduh PDF (A4)
          </a>
          <button
            type="button"
            className="doc-btn doc-btn--secondary"
            onClick={() => window.print()}
          >
            Cetak
          </button>
        </div>

        {canRespond && (
          <div className="doc-toolbar-group">
            <button
              type="button"
              className="doc-btn doc-btn--accent"
              onClick={() => {
                setPanel(panel === "approve" ? null : "approve");
                setError("");
              }}
            >
              Setujui Penawaran
            </button>
            <button
              type="button"
              className="doc-btn doc-btn--danger"
              onClick={() => {
                setPanel(panel === "reject" ? null : "reject");
                setError("");
              }}
            >
              Tolak Penawaran
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="doc-alert doc-alert--danger" role="alert">
          {error}
        </div>
      )}

      {(result?.status === "approved" || quotation.status === "approved") && (
        <div className="doc-alert doc-alert--success" role="status">
          <strong>Penawaran Telah Disetujui</strong>
          <p>
            Disetujui oleh{" "}
            <strong>
              {result?.approvedByName || quotation.approved_by_name || "Pelanggan"}
            </strong>{" "}
            pada{" "}
            {formatDateTimeId(result?.approvedAt || quotation.approved_at)}. Tim
            Cakra Labs telah menerima notifikasi dan akan menerbitkan invoice
            sesuai skema pembayaran.
          </p>
        </div>
      )}

      {(result?.status === "rejected" || quotation.status === "rejected") && (
        <div className="doc-alert doc-alert--danger" role="status">
          <strong>Penawaran Ditolak</strong>
          <p>
            Ditolak pada{" "}
            {formatDateTimeId(result?.rejectedAt || quotation.rejected_at)}.
            {(result?.rejectedReason || quotation.rejected_reason) && (
              <>
                {" "}
                Alasan:{" "}
                <em>{result?.rejectedReason || quotation.rejected_reason}</em>
              </>
            )}
          </p>
        </div>
      )}

      {quotation.status === "expired" && (
        <div className="doc-alert doc-alert--warning" role="status">
          <strong>Masa Berlaku Berakhir.</strong> Hubungi tim Cakra Labs jika
          Anda membutuhkan penawaran terbaru.
        </div>
      )}

      {quotation.status === "cancelled" && (
        <div className="doc-alert doc-alert--warning" role="status">
          <strong>Quotation Dibatalkan.</strong> Dokumen ini sudah tidak berlaku.
        </div>
      )}

      {panel === "approve" && canRespond && (
        <form
          className="doc-respond-card"
          onSubmit={(e) => {
            e.preventDefault();
            submitDecision("approve");
          }}
        >
          <h3>Konfirmasi Persetujuan Quotation</h3>
          <p>
            Dengan menyetujui penawaran ini, Anda menyepakati ruang lingkup
            pekerjaan, biaya, serta syarat &amp; ketentuan yang tercantum.
          </p>
          <label htmlFor="approver-name">Nama lengkap penyetuju</label>
          <input
            id="approver-name"
            type="text"
            className="doc-input"
            required
            placeholder="Contoh: Budi Santoso (Pemilik)"
            value={approvedByName}
            onChange={(e) => setApprovedByName(e.target.value)}
          />
          <div className="doc-toolbar-group">
            <button
              type="submit"
              className="doc-btn doc-btn--accent"
              disabled={submitting}
            >
              {submitting ? "Memproses..." : "Ya, Setujui Penawaran Ini"}
            </button>
            <button
              type="button"
              className="doc-btn doc-btn--secondary"
              onClick={() => setPanel(null)}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {panel === "reject" && canRespond && (
        <form
          className="doc-respond-card"
          onSubmit={(e) => {
            e.preventDefault();
            submitDecision("reject");
          }}
        >
          <h3>Konfirmasi Penolakan Quotation</h3>
          <p>
            Mohon cantumkan alasan penolakan atau penyesuaian yang dibutuhkan
            agar tim kami dapat membantu menyusun alternatif yang tepat.
          </p>
          <label htmlFor="reject-reason">Alasan penolakan / catatan revisi</label>
          <textarea
            id="reject-reason"
            className="doc-input"
            rows={3}
            required
            placeholder="Contoh: Perlu penyesuaian fitur atau anggaran."
            value={rejectedReason}
            onChange={(e) => setRejectedReason(e.target.value)}
          />
          <div className="doc-toolbar-group">
            <button
              type="submit"
              className="doc-btn doc-btn--danger"
              disabled={submitting}
            >
              {submitting ? "Memproses..." : "Kirim Penolakan"}
            </button>
            <button
              type="button"
              className="doc-btn doc-btn--secondary"
              onClick={() => setPanel(null)}
            >
              Batal
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
