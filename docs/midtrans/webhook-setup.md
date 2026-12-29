# Konfigurasi Webhook & Rekonsiliasi Midtrans — Cakra Labs

Webhook adalah sumber kebenaran utama yang menetapkan status pembayaran `settlement` / `capture` / `partial_refund` / `refund` dan memperbarui invoice secara atomik. Untuk kondisi saat webhook tidak sampai (mis. pengembangan lokal atau gangguan jaringan), sistem menyediakan rekonsiliasi server-to-server melalui **Midtrans Status API**.

---

## 1. URL Endpoint Webhook

```text
POST https://<domain-anda>/api/webhooks/midtrans
```

- **Development (`localhost`):** Server Midtrans tidak dapat mengirim POST ke `http://localhost:3000`. Gunakan tunnel HTTPS (mis. ngrok / Cloudflare Tunnel) sementara untuk uji webhook otomatis, atau gunakan tombol **Sinkronkan Midtrans** di dashboard admin.
- **Preview / Staging:** Daftarkan `https://<staging-domain>/api/webhooks/midtrans` di **Midtrans Dashboard (Sandbox)**.
- **Production:** Daftarkan `https://<domain-production>/api/webhooks/midtrans` di **Midtrans Dashboard (Production)**.

---

## 2. Pengaturan di Midtrans Dashboard

1. Buka **Settings → Configuration**.
2. Pada **Payment Notification URL**, masukkan:
   `https://<domain-anda>/api/webhooks/midtrans`
3. Pada **Finish / Unfinish / Error Redirect URL** (opsional; sudah dikirim per transaksi oleh server):
   - Finish: `https://<domain-anda>/payment/success`
   - Unfinish: `https://<domain-anda>/payment/pending`
   - Error: `https://<domain-anda>/payment/failed`

---

## 3. Verifikasi Keamanan & Alur Pemrosesan

Endpoint [app/api/webhooks/midtrans/route.js](../../app/api/webhooks/midtrans/route.js) dan endpoint rekonsiliasi [app/api/admin/transactions/[id]/reconcile/route.js](../../app/api/admin/transactions/%5Bid%5D/reconcile/route.js) berbagi helper murni `prepareMidtransRpcParams()` pada [lib/midtrans/signature.js](../../lib/midtrans/signature.js):

1. **Otorisasi:** Webhook tidak memerlukan sesi admin (server-to-server Midtrans); endpoint rekonsiliasi wajib `requireAdmin()`.
2. **Validasi Schema (Zod):** Memvalidasi field wajib (`order_id`, `status_code`, `gross_amount`, `signature_key`, `transaction_status`) serta field opsional refund (`refund_amount`, `refunds[]`).
3. **Verifikasi Signature SHA-512 Constant-Time (`crypto.timingSafeEqual`):**
   ```text
   SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
   ```
   Signature tidak valid pada webhook dicatat ke `webhook_events` (`signature_valid = false`, `processing_result = 'INVALID_SIGNATURE'`) dan ditolak dengan **`HTTP 403`**.
4. **Ekstraksi Nominal Refund (`extractMidtransRefundAmountIdr`):**
   - Mengutamakan field kumulatif `refund_amount` top-level; bila tidak ada, menjumlahkan `refunds[].refund_amount`.
   - Pada `partial_refund`, bila nominal tidak valid/hilang, RPC menolak dengan **`INVALID_REFUND_AMOUNT`** (tidak pernah mengasumsikan refund 100%).
   - Pada `refund` dengan `refund_amount` eksplisit namun malformed, route mengirim penanda `-1` agar RPC tetap menolak dengan `INVALID_REFUND_AMOUNT`.
5. **Deterministic `idempotency_key` (`buildMidtransWebhookIdempotencyKey`):**
   - Status non-refund:
     `${order_id}:${transaction_status}:${status_code}:${fraud_status || "none"}`
   - Status `partial_refund` / `refund`:
     Menambahkan `:ref=${refundAmountIdr ?? "none"}` serta daftar ID refund terurut (`:ids=cb:<id>,key:<key>`) bila tersedia. Refund parsial bertahap tidak saling bertabrakan, sementara notifikasi duplikat (maupun rekonsiliasi ulang + webhook terlambat) tetap menghasilkan key yang **identik**.
6. **Atomic PostgreSQL RPC (`public.process_midtrans_webhook`, 14 parameter):**
   Didefinisikan di [005_invoice_payment_enhancements.sql](../../supabase/migrations/005_invoice_payment_enhancements.sql):
   - `SECURITY DEFINER`, `SET search_path = public, pg_temp`, `EXECUTE` hanya untuk `service_role`.
   - Insert atomik `INSERT INTO public.webhook_events ... ON CONFLICT (idempotency_key) DO NOTHING RETURNING id` + `SELECT ... FOR UPDATE` untuk mencegah race condition `23505`.
   - Whitelist `p_transaction_status` (mengecualikan `'created'`).
   - Row lock `FOR UPDATE` pada `payment_transactions` dan `invoices`.
   - Validasi ketat `gross_amount_idr === payment_transactions.gross_amount_idr` (`AMOUNT_MISMATCH`).
   - Kalkulasi ulang `invoices.paid_idr` dari nilai bersih seluruh transaksi invoice.
   - Pencatatan otomatis ke `invoice_events`, `audit_logs`, dan `admin_notifications`.

---

## 4. Pemetaan Status Transaksi & Aturan Transisi

| `transaction_status` | Kontribusi `paid_idr` | Transisi / Efek Invoice | Aturan Perlindungan |
| :--- | :--- | :--- | :--- |
| `created` (internal) | `0` | Tidak ada perubahan | Ditolak di webhook whitelist |
| `pending` | `0` | `sent`/`unpaid`/`overdue` → `pending` | Ditolak bila status sebelumnya final/terminal |
| `settlement` | `gross_amount_idr` | `paid` (bila `paid >= total`) atau `partially_paid` | Tidak dapat diturunkan oleh `pending`/`expire`/`cancel`/`deny`/`failure`/`capture` |
| `capture` (`accept`) | `gross_amount_idr` | Sama seperti `settlement` | Tidak dapat menimpa `settlement` |
| `capture` (`challenge`/`deny`) | `0` | Tidak dianggap lunas | Tidak dapat menurunkan transaksi yang sudah paid |
| `partial_refund` | `GREATEST(gross - refunded, 0)` | `partially_paid` (atau `unpaid`/`overdue` bila `paid == 0`), `paid_at` dibersihkan bila turun | Menolak regresi ke `settlement`/`capture`/`pending`/gagal; menolak nominal kumulatif `<= refunded_amount_idr`; promosi ke `refund` bila `refunded >= gross` |
| `refund` | `0` | `unpaid` atau `overdue` (bila lewat `due_date`), `paid_at` dibersihkan | **Terminal** — tidak dapat kembali ke status apa pun |
| `deny` / `cancel` / `expire` / `failure` | `0` | `pending`/`sent`/`unpaid` → `unpaid` atau `overdue` | Tidak dapat menurunkan transaksi yang sudah paid/`partial_refund`/`refund` |

Jika pembayaran terverifikasi masuk pada invoice berstatus `cancelled` atau `draft`, status invoice **tidak** diubah secara diam-diam: `paid_idr` tetap tercatat untuk audit, event `payment_on_cancelled_invoice` & notifikasi `payment_reconciliation_required` dibuat, dan RPC mengembalikan kode **`RECONCILIATION_REQUIRED`**.

---

## 5. Rekonsiliasi Aman via Admin Status API

Endpoint: **`POST /api/admin/transactions/[id]/reconcile`** (tombol **Sinkronkan Midtrans** di `/admin/transactions` dan `/admin/invoices/[id]`):

- Membaca `order_id` dan `gross_amount_idr` dari database (bukan dari browser).
- Memanggil `GET /v2/{order_id}/status` menggunakan Server Key sesuai `MIDTRANS_IS_PRODUCTION`.
- Jika Midtrans mengembalikan HTTP `200` dengan `status_code: "404"`, merespons `NOT_FOUND_IN_MIDTRANS` tanpa menulis ke DB.
- Memvalidasi `order_id`, `gross_amount`, dan `signature_key` (bila tersedia), lalu memanggil `process_midtrans_webhook` yang sama.
- Mencatat `transaction.reconciled_via_midtrans` pada `audit_logs`.

---

## 6. Troubleshooting Webhook

| Gejala / Kode | Penyebab Umum | Tindakan |
| :--- | :--- | :--- |
| `webhook_events` kosong padahal Snap sukses | Aplikasi berjalan di `localhost` atau Notification URL di dashboard Midtrans belum/salah diisi | Gunakan tombol **Sinkronkan Midtrans** untuk rekonsiliasi aman; untuk otomatis, gunakan URL HTTPS publik (Staging/tunnel) di Midtrans Dashboard. |
| `HTTP 403 INVALID_SIGNATURE` | `MIDTRANS_SERVER_KEY` berbeda dengan environment pengirim (Sandbox vs Production) atau payload dimodifikasi | Cocokkan `MIDTRANS_SERVER_KEY` dan `MIDTRANS_IS_PRODUCTION` dengan dashboard Midtrans yang sesuai. |
| `HTTP 400 INVALID_AMOUNT` / `AMOUNT_MISMATCH` | `gross_amount` tidak cocok dengan `payment_transactions.gross_amount_idr` | Periksa integritas transaksi di Dashboard Midtrans; jangan memaksa update manual. |
| `HTTP 400 INVALID_REFUND_AMOUNT` | Webhook `partial_refund` tidak menyertakan `refund_amount`/`refunds[]` yang valid | Periksa rincian refund di Dashboard Midtrans dan rekonsiliasi secara manual bersama tim teknis. |
| `HTTP 404 ORDER_NOT_FOUND` | Notification berasal dari order di environment lain (mis. dev vs staging berbagi merchant) | Pastikan order ID dibuat di database environment yang sama. |
| `DUPLICATE_IGNORED` | Midtrans mengirim ulang notifikasi yang sudah diproses (atau tombol rekonsiliasi diklik ulang) | Perilaku normal dan aman; tidak ada pencatatan ganda. |
| `DOWNGRADE_IGNORED` | Webhook lama (`pending`/`expire`/partial refund lebih kecil) datang terlambat | Perilaku normal dan aman; status final terlindungi. |
| `RECONCILIATION_REQUIRED` | Pembayaran diterima pada invoice berstatus `cancelled`/`draft` | Tinjau notifikasi admin dan proses refund/penanganan bersama pelanggan. |

Admin dapat memantau seluruh riwayat transaksi dan hasil webhook secara langsung di halaman **`/admin/transactions`**.
