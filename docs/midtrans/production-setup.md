# Panduan Aktivasi Midtrans Production — Cakra Labs

> **Penting:** Dokumen ini adalah panduan persiapan menuju **Production**. Jangan mengaktifkan `MIDTRANS_IS_PRODUCTION=true` atau memasukkan Production Server Key sebelum aktivasi akun Midtrans disetujui dan seluruh pengujian HTTPS di Preview/Staging lulus.

---

## 1. Perbandingan Environment

| Aspek | Development | Preview / Staging | Production |
| :--- | :--- | :--- | :--- |
| `MIDTRANS_IS_PRODUCTION` | `false` | `false` | **`true`** |
| Snap API | `https://app.sandbox.midtrans.com/snap/v1/transactions` | `https://app.sandbox.midtrans.com/snap/v1/transactions` | `https://app.midtrans.com/snap/v1/transactions` |
| Snap JS | `https://app.sandbox.midtrans.com/snap/snap.js` | `https://app.sandbox.midtrans.com/snap/snap.js` | `https://app.midtrans.com/snap/snap.js` |
| Core Status API | `https://api.sandbox.midtrans.com/v2/{order_id}/status` | `https://api.sandbox.midtrans.com/v2/{order_id}/status` | `https://api.midtrans.com/v2/{order_id}/status` |
| Pembayaran | Simulasi (Sandbox) | Simulasi (Sandbox) | **Dana asli (Live)** |
| Webhook | Tidak terjangkau langsung (`localhost`) | `https://<staging-domain>/api/webhooks/midtrans` | `https://<domain-production>/api/webhooks/midtrans` |

Seluruh pemilihan endpoint dilakukan otomatis secara **server-side** di [lib/env.js](../../lib/env.js) dan [lib/midtrans/client.js](../../lib/midtrans/client.js). Browser tidak dapat memanipulasi mode Sandbox/Production.

---

## 2. Prasyarat Sebelum Beralih ke Production

1. **Verifikasi Akun Midtrans Production selesai** *(perlu konfirmasi status review Midtrans)*:
   - Dokumen legal/identitas usaha terverifikasi.
   - URL website live HTTPS aktif dan dapat diakses tim verifikasi.
   - Rentang harga layanan dalam IDR sudah dikonfirmasi di `/admin/settings` (`price_confirmed = true`).
   - Dokumen alur transaksi (Quotation → Approval → Invoice → Midtrans Payment) sudah tersedia.
2. **Channel pembayaran aktif** *(perlu konfirmasi di Midtrans Dashboard Production)*:
   - QRIS, GoPay, Virtual Account/Bank Transfer, atau metode lain yang disetujui akun merchant.
3. **Pengujian HTTPS Staging lulus:**
   - Penerimaan webhook otomatis via HTTPS (tercatat di `webhook_events` dengan `signature_valid = true`).
   - Skenario `settlement`, `pending`, `expire`, duplicate webhook, `partial_refund`, dan token kedaluwarsa (`410 TOKEN_EXPIRED`) teruji.
4. **Project Supabase Production siap** dengan Migration `001`–`005` dan akun `owner` aktif.

---

## 3. Pengelolaan Access Keys Production

1. Login ke [Midtrans Dashboard](https://dashboard.midtrans.com/).
2. Pastikan switcher di pojok kiri atas berada pada mode **Production** (bukan Sandbox).
3. Buka **Settings → Access Keys**.
4. Salin **Server Key** dan **Client Key** Production.
5. Masukkan hanya pada **Netlify → Site configuration → Environment variables** dengan scope **Production**:
   - `MIDTRANS_SERVER_KEY` (tandai *Contains secret values*; **jangan** diberi prefiks `NEXT_PUBLIC_`).
   - `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` (Client Key publik).
   - `MIDTRANS_IS_PRODUCTION=true`.
   - `NEXT_PUBLIC_SITE_URL=https://<domain-production>`.

> **Peringatan rotasi key:** Jika Server Key Production pernah bocor atau diganti, segera perbarui `MIDTRANS_SERVER_KEY` di Netlify dan lakukan redeploy agar verifikasi signature webhook SHA-512 dan pemanggilan Snap/Status API tidak gagal.

---

## 4. Konfigurasi Webhook & Redirect URL Production

Pada **Midtrans Dashboard (Production) → Settings → Configuration**:

1. **Payment Notification URL:**
   ```text
   https://<domain-production>/api/webhooks/midtrans
   ```
2. **Finish / Unfinish / Error Redirect URL** (opsional sebagai fallback; aplikasi juga mengirimkan URL callback per transaksi):
   - Finish: `https://<domain-production>/payment/success`
   - Unfinish: `https://<domain-production>/payment/pending`
   - Error: `https://<domain-production>/payment/failed`

---

## 5. Smoke Test Pasca-Aktivasi (Aman & Terkendali)

Setelah deploy Production selesai:

1. Cek `GET https://<domain-production>/api/health`: pastikan `midtransConfigured: true` dan `midtransMode: "production"`.
2. Lakukan **1 transaksi nominal kecil** (dana asli) melalui alur Quotation → Approval → Invoice → Bayar Sekarang.
3. Pastikan:
   - Popup Snap memuat `https://app.midtrans.com/snap/snap.js` (tanpa label *Sandbox*).
   - Notifikasi webhook otomatis masuk ke `/admin/transactions` pada tabel **Riwayat Webhook Midtrans** dengan `Signature: Valid` dan hasil `PROCESSED`.
   - Invoice otomatis berubah ke **`Lunas`**, `paid_idr` bertambah tepat sesuai nominal, dan progres quotation terhitung benar.
   - Uji tombol **Sinkronkan Midtrans** sekali pada transaksi yang sudah Lunas: pastikan respons **"Sudah tersinkronisasi."** (`DUPLICATE_IGNORED`) dan nominal tidak tercatat dua kali.
4. Pastikan refund/settlement operasional dipantau langsung di dashboard Midtrans Production dan dicatat melalui webhook/rekonsiliasi resmi (tidak ada tombol *mark paid* manual).

---

## 6. Pengamanan & Mitigasi Risiko

- **Signature SHA-512:** Verifikasi constant-time (`crypto.timingSafeEqual`) terhadap `SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)`.
- **Validasi Nominal & Order ID:** Diverifikasi terhadap database pada level RPC atomik `process_midtrans_webhook`.
- **Anti-Downgrade & Terminal Refund:** Pembayaran final (`settlement`/`capture`) tidak bisa diturunkan oleh notifikasi terlambat, dan `refund` bersifat terminal.
- **Fallback Rekonsiliasi:** Jika sewaktu-waktu webhook tertunda karena gangguan jaringan, admin dapat menekan **Sinkronkan Midtrans** di `/admin/transactions` atau `/admin/invoices/[id]`.
- Lihat detail teknis lengkap di [webhook-setup.md](webhook-setup.md) dan [sandbox-setup.md](sandbox-setup.md).

---

## 7. Referensi Resmi

- [Midtrans Snap Integration Guide](https://docs.midtrans.com/docs/snap-snap-integration-guide)
- [Midtrans HTTP Notifications / Webhooks](https://docs.midtrans.com/docs/https-notification-webhooks)
- [Midtrans Go-Live Checklist](https://docs.midtrans.com/docs/go-live)
