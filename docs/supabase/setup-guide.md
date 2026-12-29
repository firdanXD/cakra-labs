# Panduan Setup & Pengelolaan Supabase — Cakra Labs

Panduan ini mendokumentasikan arsitektur database **Supabase PostgreSQL**, urutan migration `001`–`005`, model keamanan RLS/GRANT, akun admin, strategi backup, dan verifikasi kesehatan sistem untuk **Development**, **Preview/Staging**, dan **Production**.

---

## 1. Pemisahan Project Supabase

Disarankan menggunakan project Supabase yang terpisah agar data uji tidak bercampur dengan transaksi pelanggan asli:

| Environment | Tujuan | Data | API Keys |
| :--- | :--- | :--- | :--- |
| **Development** | Pengujian lokal (`localhost:3000`) | Data uji | Keys project dev |
| **Preview / Staging** | Pengujian branch/deploy preview HTTPS Netlify | Data uji | Keys project staging (atau dev bila disepakati) |
| **Production** | Transaksi pelanggan live | Data bisnis asli | Keys project production (terpisah) |

---

## 2. API Keys & Environment Variables

Supabase mendukung format API key modern (`sb_publishable_*` / `sb_secret_*`) selain legacy JWT keys (`eyJ...`). Keduanya kompatibel dengan `@supabase/supabase-js` dan `@supabase/ssr` pada repository ini.

| Env Variable | Diambil dari (Settings → API Keys) | Kegunaan | Aturan Keamanan |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://<project-ref>.supabase.co`) | Endpoint Supabase publik & server | Publik |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_...`) atau legacy `anon` | Client browser & sesi SSR (dibatasi RLS) | Publik (tunduk pada RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_...`) atau legacy `service_role` | Backend server-only (`lib/supabase/admin.js`): inquiry publik, token publik, webhook & rekonsiliasi | **RAHASIA — bypass RLS. Jangan pernah ekspos ke browser.** |

> **Catatan:** Jangan menyimpan key asli di repository, dokumentasi, maupun screenshot.

---

## 3. Urutan Eksekusi Migration (`001`–`005`)

Untuk project Supabase baru, jalankan file SQL berikut **secara berurutan** di **Supabase Dashboard → SQL Editor → New query**:

1. [001_initial_billing_schema.sql](../../supabase/migrations/001_initial_billing_schema.sql)
   - Membuat 14 tabel inti (`admin_profiles`, `service_categories`, `business_settings`, `clients`, `document_sequences`, `project_inquiries`, `quotations`, `quotation_items`, `quotation_events`, `invoices`, `invoice_items`, `payment_transactions`, `webhook_events`, `audit_logs`), trigger `updated_at`, fungsi `is_active_admin()`, `is_owner_admin()`, `next_document_number()`, dan seluruh kebijakan RLS.
2. [002_seed_defaults.sql](../../supabase/migrations/002_seed_defaults.sql)
   - Mengisi 1 baris default `business_settings` (`id = 'default'`) dan 11 kategori layanan awal di `service_categories` (seluruhnya `price_confirmed = false` sampai harga final dikonfirmasi admin).
3. [003_quotation_enhancements.sql](../../supabase/migrations/003_quotation_enhancements.sql)
   - Menambahkan kolom token hash/enkripsi (`public_token_hash`, `public_token_encrypted`, `public_token_expires_at`), membuat tabel `admin_notifications` + RLS, dan RPC atomik `respond_to_quotation`.
4. [004_table_grants.sql](../../supabase/migrations/004_table_grants.sql)
   - Menerapkan *least-privilege* `GRANT`/`REVOKE` pada schema `public`, 15 tabel, sequence, dan RPC. Wajib pada project Supabase baru yang menonaktifkan auto-grant default.
5. [005_invoice_payment_enhancements.sql](../../supabase/migrations/005_invoice_payment_enhancements.sql)
   - Memperluas `invoices` (token hash/enkripsi, skema pembayaran, status `'sent'` melalui penggantian CHECK constraint sempit), menambah `business_settings.payment_instructions`, menambah `payment_transactions.refunded_amount_idr` (beserta CHECK `<= gross_amount_idr`), membuat tabel `invoice_events` + RLS + GRANT, dan memasang RPC atomik 14-parameter `public.process_midtrans_webhook`.

> Seluruh migration bersifat **idempotent** dan **non-destruktif** (tidak menghapus tabel maupun data). Jangan membuat migration baru tanpa kebutuhan skema yang jelas.

---

## 4. Ringkasan RLS, GRANT & RPC

### Hak Akses per Role
- **`anon` (publik):** Hanya memiliki `SELECT` pada `public.service_categories`, dan RLS membatasi hanya baris `is_active = true`. Seluruh 15 tabel lainnya menolak akses `anon` (`42501: permission denied`).
- **`authenticated` (user login):** Seluruh tabel tetap dijaga RLS (`public.is_active_admin()` atau `public.is_owner_admin()`). User non-admin atau admin dengan `is_active = false` tidak dapat membaca maupun mengubah data internal.
  - Read/Write terbatas (tanpa `DELETE`): `service_categories`, `business_settings`, `clients`.
  - Read/Update: `project_inquiries`, `admin_notifications`.
  - Append-only (`SELECT`, `INSERT`): `quotation_events`, `invoice_events`, `audit_logs`.
  - Read-only (`SELECT`): `document_sequences`, `payment_transactions`, `webhook_events`.
  - Full CRUD (dijaga RLS admin aktif / owner): `admin_profiles` (self-read, tulis owner-only), `quotations`, `quotation_items`, `invoices`, `invoice_items`.
- **`service_role` (server-side saja):** Hak akses penuh untuk operasi tepercaya (submission inquiry publik, akses quotation/invoice publik bertoken SHA-256, webhook Midtrans, dan rekonsiliasi).

### Fungsi RPC (`SECURITY DEFINER`)
| RPC | Akses `EXECUTE` | Fungsi |
| :--- | :--- | :--- |
| `next_document_number(p_doc_type)` | `authenticated`, `service_role` | Membuat nomor atomik `INQ/QT/INV-YYYY-XXXX` (memverifikasi `service_role` atau `is_active_admin()`). |
| `respond_to_quotation(...)` | `service_role` saja | Persetujuan/penolakan quotation publik secara atomik (`FOR UPDATE`, anti double-approval). |
| `process_midtrans_webhook(...)` (14 param) | `service_role` saja | Pemrosesan webhook & rekonsiliasi Midtrans atomik (`search_path = public, pg_temp`, idempotent, validasi nominal & refund). |

---

## 5. Membuat Akun Admin Pertama (`owner`)

Tidak ada fitur registrasi admin publik dan tidak ada password default hardcoded.

1. Buka **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Masukkan email admin resmi dan password kuat (centang **Auto Confirm User**).
3. Salin UUID user yang baru dibuat, lalu jalankan di **SQL Editor**:
   ```sql
   INSERT INTO public.admin_profiles (id, full_name, email, role, is_active)
   VALUES (
     '<UUID-USER-AUTH>',
     'Nama Owner',
     'admin@cakralabs.id',
     'owner',
     true
   )
   ON CONFLICT (id) DO UPDATE
     SET role = 'owner', is_active = true;
   ```
4. Untuk menambahkan staf admin lain, ulangi langkah di atas dengan `role = 'admin'`.
5. Untuk menonaktifkan akses admin lama, ubah `is_active = false` di `public.admin_profiles` (lebih aman daripada menghapus baris agar riwayat audit tetap utuh).

---

## 6. Konfigurasi Supabase Auth URL

Pada **Authentication → URL Configuration**:
- **Site URL:**
  - Development: `http://localhost:3000`
  - Production: `https://<domain-production>`
- **Redirect URLs:** Tambahkan domain yang diizinkan (mis. `http://localhost:3000/**`, `https://<staging-domain>/**`, `https://<domain-production>/**`).

---

## 7. Backup & Recovery Database

Kebijakan backup resmi bergantung pada tier paket Supabase *(tier paket project Production perlu konfirmasi pemilik)*:

- **Free Plan:** Supabase **tidak** menyediakan backup otomatis. Wajib melakukan backup manual rutin menggunakan Supabase CLI (`supabase db dump`) atau `pg_dump` dan menyimpannya di penyimpanan aman terenkripsi di luar repo Git.
- **Pro Plan:** Termasuk **Automatic Daily Backups** (retensi 7 hari). Add-on **Point-in-Time Recovery (PITR)** tersedia berbayar bila membutuhkan pemulihan hingga detik tertentu.
- **Team / Enterprise:** Retensi backup harian lebih panjang (14–30 hari) serta opsi PITR.

> **Penting:** Backup Postgres Supabase hanya mencakup skema & data tabel database. Objek di Supabase Storage (jika kelak digunakan), Edge Functions, dan konfigurasi Auth/Dashboard harus didokumentasikan atau di-backup secara terpisah.

**Saran operasional:** Lakukan uji restore (*restore drill*) ke project staging terpisah sebelum go-live agar prosedur pemulihan terbukti bekerja.

---

## 8. Verifikasi Kesehatan Sistem

### Cek Read-Only SQL Pasca-Migration
```sql
-- 1. Pastikan seluruh 16 tabel public mengaktifkan RLS
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Pastikan jumlah kategori layanan awal
SELECT COUNT(*) AS total_categories,
       COUNT(*) FILTER (WHERE is_active) AS active_categories,
       COUNT(*) FILTER (WHERE price_confirmed) AS confirmed_prices
FROM public.service_categories;

-- 3. Pastikan signature 14 parameter process_midtrans_webhook & privilege execute
SELECT routine_name,
       pg_get_function_identity_arguments(p.oid) AS args
FROM information_schema.routines r
JOIN pg_proc p ON p.proname = r.routine_name
JOIN pg_namespace n ON n.oid = p.pronamespace AND n.nspname = r.routine_schema
WHERE r.routine_schema = 'public'
  AND r.routine_name = 'process_midtrans_webhook';

SELECT grantee, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name = 'process_midtrans_webhook'
ORDER BY grantee, privilege_type;
```

### Cek Endpoint Aplikasi
- `GET /api/health` → `supabaseConfigured: true`
- `GET /api/services` → HTTP `200`, daftar kategori layanan aktif

---

## 9. Referensi Resmi

- [Supabase Database Backups & PITR](https://supabase.com/docs/guides/platform/backups)
- [Supabase API Keys (`sb_publishable` / `sb_secret`)](https://supabase.com/docs/guides/api/api-keys)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
