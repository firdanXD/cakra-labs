# Panduan Operasional Admin — Cakra Labs

Panduan kerja harian bagi tim **Cakra Labs** (`owner` dan `admin`) untuk mengelola seluruh siklus transaksi: **Inquiry → Quotation → Approval → Invoice → Midtrans Payment → Rekonsiliasi**.

---

## 1. Login, Logout & Manajemen Sesi

- Buka `/admin/login` dan masuk menggunakan email + password akun Supabase Auth yang sudah terdaftar dan **aktif** (`admin_profiles.is_active = true`).
- Jika sesi berakhir (*session expired*) atau belum login, aplikasi otomatis mengarahkan ke `/admin/login`.
- Gunakan tombol logout pada sidebar untuk mengakhiri sesi di perangkat bersama.
- Sidebar utama memuat: **Dashboard**, **Clients**, **Inquiries**, **Quotations**, **Invoices**, **Transactions**, dan **Settings**.

---

## 2. Mengelola Client (`/admin/clients`)

- Tambah pelanggan baru dari halaman `/admin/clients` atau langsung dari detail inquiry (*Hubungkan ke Client*).
- Simpan nama lengkap, nama perusahaan, email, nomor WhatsApp, alamat, serta NPWP/catatan bila diperlukan.
- Klik nama client untuk membuka `/admin/clients/[id]` dan melihat seluruh riwayat inquiry, quotation, invoice, dan transaksi terkait.

---

## 3. Mengelola Inquiry (`/admin/inquiries`)

- Permintaan penawaran dari form publik `/request-quote` otomatis masuk dengan nomor `INQ-YYYY-XXXX` dan status **`Baru`**.
- Di `/admin/inquiries/[id]`, admin dapat:
  - Mengubah status (`Baru` → `Ditinjau` → `Draft Quotation` → `Quotation Terkirim` → `Disetujui` / `Ditolak` / `Dibatalkan`).
  - Menambahkan **catatan internal** (tidak pernah ditampilkan ke pelanggan).
  - Menautkan inquiry ke client existing atau membuat client baru dari data inquiry.
  - Memulai pembuatan quotation langsung dari inquiry.

---

## 4. Membuat, Mengirim & Mengelola Quotation (`/admin/quotations`)

1. Buka `/admin/quotations/new` (atau tombol *Buat Quotation* dari inquiry).
2. Pilih client, isi detail proyek, daftar item pekerjaan (quantity, unit, harga satuan integer Rupiah), diskon, pajak (opsional), masa berlaku, estimasi pengerjaan, serta skema pembayaran (**Full Payment**, **DP**, atau **Milestone/Termin**).
3. Quotation tersimpan sebagai **Draft** dengan nomor atomik `QT-YYYY-XXXX`. Selama masih `Draft`, item dan harga dapat diedit di `/admin/quotations/[id]`.
4. Klik **Kirim Quotation & Buat Tautan** untuk menghasilkan tautan publik bertoken aman (`/quotation/[token]`).
   - Saat ini provider email belum terhubung (`emailSent: false`). Gunakan tombol **Salin Tautan** atau **Kirim via WhatsApp**.
5. Admin juga dapat mengunduh **PDF A4**, melakukan **Duplikasi** untuk membuat revisi baru, **Buat Ulang Tautan** (menonaktifkan tautan lama), atau **Batalkan Quotation**.

---

## 5. Approval / Rejection Pelanggan

- Pelanggan membuka `/quotation/[token]` (tanpa login) untuk meninjau penawaran, mencetak, atau mengunduh PDF A4.
- **Setujui Penawaran:** Pelanggan mengisi nama penyetuju; status berubah menjadi `Disetujui` secara atomik, waktu & IP tercatat di `quotation_events`, dan muncul notifikasi di admin.
- **Tolak Penawaran:** Pelanggan mengisi alasan penolakan; status berubah menjadi `Ditolak` dan tidak bisa dilanjutkan ke invoice.
- Keputusan pelanggan bersifat final dan tidak bisa diubah ulang lewat tautan publik.

---

## 6. Membuat Invoice (Full, DP, Termin, Pelunasan) (`/admin/invoices`)

- Invoice hanya dapat dibuat dari quotation berstatus **`Disetujui`** (`approved`) atau **`Dikonversi ke Invoice`** (`converted`).
- Dari `/admin/quotations/[id]`, klik **Buat Invoice dari Quotation** (atau buka `/admin/invoices/new?quotationId=...`).
- Jenis invoice:
  - **Pembayaran Penuh (`full`)** — hanya diizinkan bila belum ada invoice aktif lain.
  - **Down Payment (`dp`)** — menghitung otomatis sesuai persentase DP.
  - **Termin (`milestone`)** — berdasarkan persentase atau nominal integer Rupiah.
  - **Pelunasan (`final`)** — otomatis menggunakan sisa nilai quotation yang belum ditagihkan.
- Sistem otomatis memblokir pembuatan invoice bila total seluruh invoice aktif melebihi total nilai quotation.
- Nomor invoice dibuat atomik dengan format `INV-YYYY-XXXX`.

---

## 7. Menerbitkan & Membagikan Invoice

1. Periksa draft invoice di `/admin/invoices/[id]`.
2. Klik **Terbitkan & Buat Tautan Pembayaran** untuk mengaktifkan `/invoice/[token]` (status berubah ke `Terkirim`).
3. Bagikan tautan melalui **Salin Tautan** atau **Kirim via WhatsApp**, serta lampirkan **Unduh PDF (A4)** bila diperlukan.
4. **Masa berlaku tautan:** Tautan invoice berlaku 90 hari sejak diterbitkan. Bila kedaluwarsa, keempat endpoint publik invoice otomatis menolak dengan `410 TOKEN_EXPIRED`. Klik **Buat Ulang Tautan** di `/admin/invoices/[id]` untuk menerbitkan tautan baru (tautan lama otomatis tidak berlaku).
5. **Pembatalan invoice:** Hanya dapat dilakukan bila belum ada pembayaran terverifikasi (`paid_idr === 0`). Tautan publik langsung dinonaktifkan.

---

## 8. Memantau Pembayaran Midtrans

- Pelanggan menekan **Bayar Sekarang** di `/invoice/[token]`. Backend mengambil nominal langsung dari `invoices.remaining_idr` dan membuat sesi Midtrans Snap.
- Setelah pembayaran, halaman `/payment/success|pending|failed` hanya menampilkan informasi status dari database; redirect browser **tidak** mengubah invoice menjadi Lunas.
- Status **`Lunas`** hanya ditetapkan setelah webhook Midtrans terverifikasi (atau hasil rekonsiliasi Status API).
- **Tidak ada tombol mark paid manual** demi menjaga integritas keuangan dan audit trail.

---

## 9. Sinkronisasi / Rekonsiliasi Transaksi

Jika pelanggan sudah menyelesaikan pembayaran tetapi status invoice belum berubah (mis. webhook tertunda atau sedang uji di `localhost`):

1. Buka `/admin/transactions` atau bagian **Transaksi Midtrans** pada `/admin/invoices/[id]`.
2. Klik **Sinkronkan Midtrans** pada baris transaksi terkait.
3. Backend akan:
   - Memanggil Midtrans Status API menggunakan `order_id` dari database.
   - Memvalidasi `signature_key` (bila tersedia), `order_id`, dan `gross_amount`.
   - Memproses pembaruan melalui RPC `process_midtrans_webhook` yang sama dengan webhook (aman dari duplikasi & downgrade).
   - Mencatat jejak audit `transaction.reconciled_via_midtrans`.
4. Arti umpan balik tombol:
   - `Sinkron: settlement (invoice: paid)` — status berhasil diperbarui.
   - `Sudah tersinkronisasi.` — `DUPLICATE_IGNORED`, pembayaran tidak dicatat dua kali.
   - `Status tetap ... (anti-downgrade).` — status lokal sudah lebih final.
   - `Belum terbentuk di Midtrans.` — pelanggan belum memilih metode pembayaran di popup Snap.

---

## 10. Membaca Progres Pembayaran Quotation

Di `/admin/quotations` dan `/admin/quotations/[id]`, kartu **Progres Pembayaran Quotation** dihitung otomatis di server dari invoice aktif dan transaksi Midtrans terverifikasi:

| Status Progres | Arti |
| :--- | :--- |
| **Belum Ditagihkan** | Belum ada invoice aktif (atau semua invoice dibatalkan/kedaluwarsa). |
| **Menunggu Pembayaran** | Sudah ada invoice aktif, belum ada pembayaran terverifikasi (`0%`). |
| **Dibayar Sebagian** | Sebagian nilai quotation sudah terverifikasi (`1%`–`99%`). |
| **Lunas** | Seluruh nilai quotation telah dibayar dan terverifikasi (`100%`). Tombol *Buat Invoice dari Quotation* disembunyikan bila `sisa belum ditagihkan = Rp0`. |

Pada `/admin/quotations/[id]`, tabel **Invoice Terkait** menampilkan seluruh invoice DP, termin, dan pelunasan (invoice `cancelled`/`expired` ditandai *Tidak dihitung*).

---

## 11. Menangani Refund & Transaksi Bermasalah

- **`partial_refund`:** Nominal yang dikembalikan disimpan di `payment_transactions.refunded_amount_idr`. Invoice dan progres quotation otomatis menghitung nilai bersih (`gross - refunded`), menampilkan baris **Total refund tercatat**, dan mengirim notifikasi `payment_refunded`.
- **Full `refund`:** Bersifat terminal; transaksi tidak akan pernah kembali ke `settlement` walaupun ada webhook terlambat. Invoice turun kembali ke `unpaid` atau `overdue` (bila lewat jatuh tempo).
- **`INVALID_REFUND_AMOUNT`:** Terjadi bila Midtrans mengirim `partial_refund` tanpa nominal refund valid. Periksa detail transaksi di Dashboard Midtrans lalu lakukan rekonsiliasi.
- **`AMOUNT_MISMATCH`:** Nominal webhook berbeda dari database. Pembaruan diblokir dan tercatat di `audit_logs` — segera investigasi di Dashboard Midtrans.
- **`RECONCILIATION_REQUIRED` (pembayaran pada invoice dibatalkan):** Status invoice tetap `cancelled`/`draft`, `paid_idr` tetap tercatat untuk audit, peringatan kuning muncul di `/admin/quotations/[id]`, dan notifikasi `payment_reconciliation_required` dikirim. Segera tindak lanjuti refund atau penerbitan ulang bersama tim keuangan.

---

## 12. Pengaturan Bisnis & Kategori Layanan (`/admin/settings`)

- **Identitas Bisnis (`business_settings`):** Nama perusahaan, tagline, email, WhatsApp, alamat, NPWP, default pajak/DP/masa berlaku quotation, syarat & ketentuan default, serta **instruksi pembayaran** (tampil di invoice dan PDF A4).
- **Kategori Layanan (`service_categories`):** Tambah/edit kategori untuk form `/request-quote`, aktif/nonaktifkan kategori, atur urutan tampil, rentang harga IDR, serta centang **`price_confirmed`** hanya setelah rentang harga resmi disetujui pemilik bisnis.
