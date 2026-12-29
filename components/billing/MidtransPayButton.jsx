"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatIdr } from "@/lib/billing/format";

function loadSnapScript(src, clientKey) {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && window.snap) {
      resolve(window.snap);
      return;
    }
    const existing = document.querySelector(`script[data-midtrans-snap="true"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.snap));
      existing.addEventListener("error", () => reject(new Error("Gagal memuat script Midtrans Snap.")));
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.setAttribute("data-client-key", clientKey);
    script.setAttribute("data-midtrans-snap", "true");
    script.async = true;
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error("Gagal memuat script Midtrans Snap."));
    document.body.appendChild(script);
  });
}

export default function MidtransPayButton({
  token,
  remainingIdr,
  midtransConfigured = false,
  midtransClientKey = "",
  snapScriptUrl = "",
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function syncStatus() {
    try {
      await fetch(`/api/invoices/${token}/status`, { cache: "no-store" });
      router.refresh();
    } catch {
      router.refresh();
    }
  }

  async function handlePay() {
    if (busy) return;
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/invoices/${token}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setMessage({
          tone: "danger",
          text: payload?.error?.message || "Gagal membuat transaksi pembayaran.",
        });
        return;
      }

      const { snapToken, redirectUrl, orderId } = payload.data;
      const scriptUrl = payload.data.snapScriptUrl || snapScriptUrl;

      if (midtransClientKey && scriptUrl && snapToken) {
        try {
          const snap = await loadSnapScript(scriptUrl, midtransClientKey);
          snap.pay(snapToken, {
            onSuccess: () => {
              setMessage({
                tone: "warning",
                text: `Pembayaran untuk ${orderId} telah dikirim. Status Lunas akan diperbarui otomatis setelah verifikasi webhook Midtrans.`,
              });
              syncStatus();
            },
            onPending: () => {
              setMessage({
                tone: "warning",
                text: `Menunggu penyelesaian pembayaran (${orderId}). Silakan ikuti instruksi pembayaran yang dipilih.`,
              });
              syncStatus();
            },
            onError: () => {
              setMessage({
                tone: "danger",
                text: `Pembayaran gagal diproses (${orderId}). Anda dapat mencoba kembali.`,
              });
              syncStatus();
            },
            onClose: () => {
              setMessage({
                tone: "warning",
                text: "Jendela pembayaran ditutup. Jika Anda sudah membayar, status akan diperbarui otomatis setelah konfirmasi Midtrans.",
              });
              syncStatus();
            },
          });
          return;
        } catch {
          if (redirectUrl) {
            window.location.assign(redirectUrl);
            return;
          }
        }
      }

      if (redirectUrl) {
        window.location.assign(redirectUrl);
        return;
      }

      setMessage({
        tone: "danger",
        text: "Sesi pembayaran tidak mengembalikan tautan Snap yang valid.",
      });
    } catch {
      setMessage({
        tone: "danger",
        text: "Tidak dapat terhubung ke server. Silakan coba lagi.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {!midtransConfigured && (
        <div className="doc-alert doc-alert--warning" role="note">
          <strong>Gateway Midtrans Sandbox belum dikonfigurasi.</strong> Tombol
          pembayaran online akan aktif setelah{" "}
          <code>MIDTRANS_SERVER_KEY</code> dan{" "}
          <code>NEXT_PUBLIC_MIDTRANS_CLIENT_KEY</code> diisi pada server.
        </div>
      )}

      {message && (
        <div className={`doc-alert doc-alert--${message.tone}`} role="status">
          {message.text}
        </div>
      )}

      <div className="doc-toolbar-group">
        <button
          type="button"
          className="doc-btn doc-btn--accent"
          disabled={busy || !midtransConfigured}
          onClick={handlePay}
        >
          {busy
            ? "Menyiapkan pembayaran..."
            : `Bayar Sekarang — ${formatIdr(remainingIdr)}`}
        </button>
      </div>
    </div>
  );
}
