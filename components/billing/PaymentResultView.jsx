import Link from "next/link";
import {
  INVOICE_STATUS_META,
  PAYMENT_STATUS_META,
  formatDateTimeId,
  formatIdr,
} from "@/lib/billing/format";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export default async function PaymentResultView({ variant, orderId = "" }) {
  let tx = null;

  if (orderId && /^[A-Za-z0-9_-]{4,64}$/.test(orderId) && isSupabaseConfigured()) {
    const admin = getSupabaseAdminClient();
    const { data } = await admin
      .from("payment_transactions")
      .select(
        "order_id, payment_type, gross_amount_idr, transaction_status, settlement_time, created_at, invoices(invoice_number, project_name, status, total_idr, paid_idr, remaining_idr)",
      )
      .eq("order_id", orderId)
      .maybeSingle();
    tx = data || null;
  }

  const copy = {
    success: {
      title: "Pembayaran Sedang Diverifikasi",
      subtitle:
        "Redirect ke halaman ini tidak otomatis mengubah status invoice menjadi Lunas. Status resmi selalu berasal dari notifikasi webhook Midtrans yang terverifikasi.",
      tone: "success",
    },
    pending: {
      title: "Menunggu Penyelesaian Pembayaran",
      subtitle:
        "Silakan selesaikan pembayaran sesuai instruksi metode pembayaran yang Anda pilih di Midtrans.",
      tone: "warning",
    },
    failed: {
      title: "Pembayaran Belum Berhasil",
      subtitle:
        "Transaksi gagal, dibatalkan, atau kedaluwarsa. Anda dapat membuka kembali tautan invoice untuk mencoba membayar ulang.",
      tone: "danger",
    },
  }[variant];

  const txMeta = tx ? PAYMENT_STATUS_META[tx.transaction_status] : null;
  const invMeta = tx?.invoices ? INVOICE_STATUS_META[tx.invoices.status] : null;

  return (
    <main className="doc-shell" style={{ maxWidth: 640 }}>
      <article className="doc-paper">
        <header className="doc-banner">
          <div className="doc-brand">
            <img src="/mark.png" width="30" height="30" alt="" />
            <div>
              <strong>Cakra Labs</strong>
              <span>Status Pembayaran Midtrans</span>
            </div>
          </div>
        </header>
        <div className="doc-body" style={{ display: "grid", gap: 16 }}>
          <div className={`doc-alert doc-alert--${copy.tone}`}>
            <strong style={{ fontSize: 16 }}>{copy.title}</strong>
            <p>{copy.subtitle}</p>
          </div>

          {tx ? (
            <div className="doc-terms-box" style={{ whiteSpace: "normal", display: "grid", gap: 8 }}>
              <div><strong>Order ID:</strong> <span style={{ fontFamily: "var(--mono)" }}>{tx.order_id}</span></div>
              <div><strong>Invoice:</strong> <span style={{ fontFamily: "var(--mono)" }}>{tx.invoices?.invoice_number || "-"}</span></div>
              <div><strong>Nominal Transaksi:</strong> <span style={{ fontFamily: "var(--mono)" }}>{formatIdr(tx.gross_amount_idr)}</span></div>
              <div><strong>Status Transaksi (DB):</strong> {txMeta?.label || tx.transaction_status}</div>
              <div><strong>Status Invoice (DB):</strong> {invMeta?.label || tx.invoices?.status || "-"}</div>
              <div><strong>Sisa Tagihan (DB):</strong> <span style={{ fontFamily: "var(--mono)" }}>{formatIdr(tx.invoices?.remaining_idr ?? 0)}</span></div>
              <div><strong>Waktu:</strong> {formatDateTimeId(tx.settlement_time || tx.created_at)}</div>
            </div>
          ) : (
            <p className="doc-copy">
              {orderId
                ? `Data transaksi untuk Order ID "${orderId}" belum ditemukan pada database.`
                : "Tidak ada Order ID yang disertakan pada halaman ini."}
            </p>
          )}

          <div className="doc-toolbar-group">
            <Link href="/" className="doc-btn doc-btn--primary">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </article>
    </main>
  );
}
