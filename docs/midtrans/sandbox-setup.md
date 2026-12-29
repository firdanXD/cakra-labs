# Konfigurasi Midtrans Sandbox — Cakra Labs

Panduan ini menjelaskan cara mengaktifkan dan menguji integrasi **Midtrans Snap Sandbox** pada environment **Development** dan **Preview/Staging** tanpa mengekspos kredensial rahasia.

Untuk langkah transisi ke live, lihat [production-setup.md](production-setup.md). Untuk detail webhook dan rekonsiliasi, lihat [webhook-setup.md](webhook-setup.md).

---

## 1. Ambil API Keys Sandbox

1. Login ke [Midtrans Dashboard (Sandbox)](https://dashboard.sandbox.midtrans.com/).
2. Pastikan mode di pojok kiri atas berada pada **Sandbox**.
3. Buka **Settings → Access Keys**.
4. Salin:
   - **Server Key** (umumnya berawalan `SB-Mid-server-...`; pada beberapa akun Sandbox terbaru bisa menggunakan format akses key tanpa prefiks `SB-` — *pastikan selalu diambil dari tab Sandbox* dan verifikasi autentikasi ke `api.sandbox.midtrans.com`).
   - **Client Key** (umumnya berawalan `SB-Mid-client-...` atau format terbaru dari tab Sandbox yang sama).

---

## 2. Konfigurasi Environment Variables

### Development (`.env.local`)
```env
MIDTRANS_SERVER_KEY=<sandbox-server-key>
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=<sandbox-client-key>
MIDTRANS_IS_PRODUCTION=false
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Preview / Staging (Netlify Env Scope: Deploy Previews / Branch deploys)
```env
MIDTRANS_SERVER_KEY=<sandbox-server-key>
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=<sandbox-client-key>
MIDTRANS_IS_PRODUCTION=false
NEXT_PUBLIC_SITE_URL=https://<staging-domain>
```

> **Penting:**
> - Jangan pernah memberi prefiks `NEXT_PUBLIC_` pada `MIDTRANS_SERVER_KEY` atau `MIDTRANS_IS_PRODUCTION`.
> - Jangan commit `.env.local` ke repository Git.
> - `MIDTRANS_IS_PRODUCTION` dibaca secara server-side saja di [lib/env.js](../../lib/env.js).

---

## 3. Endpoint Midtrans yang Digunakan

| Mode | Snap Create API | Snap JS | Core Status API |
| :--- | :--- | :--- | :--- |
| Sandbox (`false`) | `https://app.sandbox.midtrans.com/snap/v1/transactions` | `https://app.sandbox.midtrans.com/snap/snap.js` | `https://api.sandbox.midtrans.com/v2/{order_id}/status` |
| Production (`true`) | `https://app.midtrans.com/snap/v1/transactions` | `https://app.midtrans.com/snap/snap.js` | `https://api.midtrans.com/v2/{order_id}/status` |

---

## 4. Alur Pembuatan Transaksi Snap

Implementasi pada `POST /api/invoices/[token]/pay` ([route.js](../../app/api/invoices/%5Btoken%5D/pay/route.js)):

1. Memvalidasi token publik invoice dan masa berlakunya melalui [invoice-service.js](../../lib/billing/invoice-service.js) (menolak `404` bila tidak ditemukan atau `410 TOKEN_EXPIRED` bila kedaluwarsa).
2. Memastikan invoice masih dapat dibayar (`isInvoicePayable` pada [invoice-logic.js](../../lib/billing/invoice-logic.js)).
3. Mengambil nominal tagihan **hanya dari database** (`invoices.remaining_idr`), bukan dari browser.
4. **Proteksi klik ganda:** Bila sudah ada sesi Snap aktif (`created`/`pending`) dengan nominal sama dalam 23 jam terakhir, token Snap tersebut digunakan kembali (`reused: true`).
5. Bila belum ada, backend memanggil `createSnapTransaction()` ([client.js](../../lib/midtrans/client.js)) dengan `order_id` unik (`INV-YYYY-XXXX-<timestamp>`, maks. 50 karakter), callback redirect (`/payment/success|pending|failed`), dan masa berlaku 24 jam.
6. Menyimpan transaksi awal ke `payment_transactions` dengan `transaction_status = 'created'`.

---

## 5. Simulasi Pembayaran Sandbox

Gunakan [Midtrans Payment Simulator](https://simulator.sandbox.midtrans.com/) untuk mensimulasikan pembayaran:
- **QRIS / GoPay**
- **Virtual Account / Bank Transfer** (BCA, BNI, BRI, Permata, Mandiri Bill)
- Skenario `settlement`, `pending`, `expire`, `cancel`, `deny`, dan `partial_refund` / `refund` (melalui Dashboard Sandbox / Refund API).

### Ringkasan Pengujian Sandbox yang Sudah Terverifikasi
- Pembuatan Snap token dan autentikasi key ke server Sandbox terkonfirmasi berhasil (`GET /api/health` → `midtransMode: "sandbox"`).
- Pengujian alur pembayaran penuh bertahap (DP 30% via QRIS + Pelunasan 70% via Bank Transfer) telah berhasil terverifikasi melalui Midtrans Sandbox Status API & rekonsiliasi aman, membawa invoice terkait menjadi `Lunas` dan progres quotation menjadi `100%` (**Lunas**).
- **Keterbatasan lokal:** Webhook HTTP POST otomatis belum diterima langsung di `http://localhost:3000` karena Midtrans tidak dapat menjangkau `localhost`. Pengujian webhook HTTPS otomatis **wajib** dilanjutkan pada URL Preview/Staging Netlify atau tunnel HTTPS sebelum Production.

---

## 6. Checklist Sebelum Pindah ke Production

- Seluruh skenario Sandbox (termasuk webhook HTTPS otomatis, duplicate webhook, expire, dan partial refund) berhasil dan tercatat benar pada `payment_transactions` dan `webhook_events`.
- Invoice hanya berubah ke `paid` melalui webhook SHA-512 yang valid atau rekonsiliasi Status API.
- Lanjutkan ke prosedur resmi di [production-setup.md](production-setup.md).
