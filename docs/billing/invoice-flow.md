# Alur Invoice Cakra Labs

Dokumen ini menjelaskan siklus hidup invoice mulai dari quotation yang disetujui hingga pelunasan dan sinkronisasi progres pembayaran quotation.

Untuk detail formula nominal, termin, dan refund, lihat [payment-scheme.md](payment-scheme.md).

---

## 1. Prasyarat & Pembuatan Invoice

- Quotation harus berstatus **`approved`** atau **`converted`** (untuk termin/pelunasan lanjutan).
- Nomor invoice dibuat secara atomik melalui RPC `next_document_number('invoice')` dengan format **`INV-YYYY-XXXX`**.
- Sistem mencegah invoice ganda dan over-invoicing (`validateQuotationInvoicing` di [invoice-logic.js](../../lib/billing/invoice-logic.js)):
  - Tidak boleh membuat invoice `full` kedua pada quotation yang sama.
  - Tidak boleh membuat invoice DP/termin/pelunasan baru jika sudah terdapat invoice `full` aktif.
  - Total seluruh invoice aktif (`status NOT IN ('cancelled', 'expired')`) tidak boleh melebihi total nilai quotation.
- Saat invoice pertama dibuat dari quotation `approved`, status quotation berpindah menjadi `converted`.

---

## 2. Status Invoice

| Status | Keterangan |
| :--- | :--- |
| `draft` | Masih disusun admin; dapat diedit; belum memiliki tautan publik. |
| `sent` | Telah diterbitkan dan memiliki tautan publik bertoken aman (`/invoice/[token]`). |
| `unpaid` | Belum dibayar (mis. percobaan sebelumnya expire/cancel/deny sehingga klien dapat mencoba lagi, atau setelah full refund sebelum jatuh tempo). |
| `pending` | Sesi pembayaran Midtrans sedang menunggu penyelesaian. |
| `partially_paid` | Sebagian tagihan telah terverifikasi (atau setelah partial refund). |
| `paid` | Seluruh nominal invoice telah terverifikasi oleh webhook Midtrans / rekonsiliasi Status API. |
| `overdue` | Melewati tanggal jatuh tempo tanpa pelunasan. |
| `cancelled` | Dibatalkan admin (hanya bila belum ada pembayaran terverifikasi `paid_idr === 0`); token publik dinonaktifkan. |
| `expired` | Masa berlaku invoice berakhir. |

---

## 3. Keamanan & Masa Berlaku Token Publik

- Token acak 256-bit (`base64url`) dibuat oleh [token-crypto.js](../../lib/billing/token-crypto.js).
- Database hanya menyimpan:
  - `public_token_hash` (SHA-256 untuk lookup).
  - `public_token_encrypted` (AES-256-GCM agar admin dapat menyalin ulang tautan).
  - `public_token_expires_at` (default 90 hari sejak diterbitkan via `POST /api/admin/invoices/[id]/send`).
  - `public_token` mentah selalu **`NULL`**.
- **Validasi terpusat ([invoice-service.js](../../lib/billing/invoice-service.js)):** Keempat endpoint publik invoice + halaman SSR `/invoice/[token]` seluruhnya melewati `resolvePublicInvoiceByToken()` / `validatePublicInvoiceAccess()`:
  - `GET /api/invoices/[token]`
  - `GET /api/invoices/[token]/pdf`
  - `POST /api/invoices/[token]/pay`
  - `GET /api/invoices/[token]/status`
  - Token tidak valid / `draft` → **`404 NOT_FOUND`** (`Cache-Control: no-store`).
  - Token kedaluwarsa (`public_token_expires_at <= NOW()` atau format tanggal invalid / fail-closed) → **`410 TOKEN_EXPIRED`** (`Cache-Control: no-store`, **tanpa membocorkan data internal invoice**).
  - Halaman `/invoice/[token]` menampilkan kartu netral *Tautan Invoice Kedaluwarsa* bila kedaluwarsa.
- **Regenerasi tautan:** Admin dapat menekan *Buat Ulang Tautan* di `/admin/invoices/[id]`, yang mengganti hash & ciphertext sehingga tautan lama otomatis tidak berlaku.
- DTO publik tidak pernah mengekspos UUID internal maupun raw payload Midtrans.

---

## 4. Jejak Audit & Riwayat Status

Setiap perubahan penting dicatat pada:
- `public.invoice_events` — kronologi terstruktur (`created`, `updated`, `sent`, `viewed`, `link_regenerated`, `payment_initiated`, `payment_*`, `payment_on_cancelled_invoice`, `cancelled`).
- `public.audit_logs` — log audit admin, webhook, anomali (`payment.amount_mismatch`, `payment.invalid_refund_amount`, `payment.received_on_cancelled_invoice`), dan rekonsiliasi (`transaction.reconciled_via_midtrans`).

---

## 5. Dokumen PDF A4

Tersedia melalui `pdf-lib` (murni JavaScript, kompatibel Netlify serverless):
- Admin: `GET /api/admin/invoices/[id]/pdf`
- Publik (bertoken valid & belum kedaluwarsa): `GET /api/invoices/[token]/pdf`

Menampilkan logo & identitas Cakra Labs, `INV-YYYY-XXXX`, referensi quotation, informasi klien, rincian item, Subtotal/Diskon/Pajak/Total/Sudah Dibayar/Sisa Tagihan, riwayat pembayaran, serta instruksi pembayaran dari `business_settings.payment_instructions`.

---

## 6. Keterhubungan ke Progres Pembayaran Quotation

Setiap perubahan status invoice dan transaksi Midtrans terverifikasi secara otomatis tercermin (melalui kalkulasi server-side real-time) pada:
- Daftar quotation `/admin/quotations` (kolom **Progres Pembayaran**).
- Detail quotation `/admin/quotations/[id]` (kartu **Progres Pembayaran Quotation** & tabel **Invoice Terkait**).
- Endpoint `GET /api/admin/quotations` dan `GET /api/admin/quotations/[id]`.
- Halaman quotation publik `/quotation/[token]` (banner read-only untuk quotation `converted` tanpa ID internal/token).
