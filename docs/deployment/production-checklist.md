# Checklist Kesiapan Production — Cakra Labs

Daftar periksa operasional dan teknis sebelum mengaktifkan website transaksi Cakra Labs di **Production** (Netlify + Supabase Production + Midtrans Production).

**Legenda Status:**
- **Ready** — Sudah diimplementasikan dan terverifikasi pada repository/environment uji lokal.
- **Belum dikonfigurasi** — Belum diisi atau belum dibuat untuk environment Production.
- **Membutuhkan tindakan manual** — Perlu keputusan/eksekusi manual oleh pemilik bisnis atau administrator.
- **Perlu pengujian tambahan** — Sudah siap di kode, tetapi belum teruji end-to-end di environment HTTPS Staging/Production.

> **Status keseluruhan saat ini:** **Belum siap go-live Production** (fase saat ini adalah kesiapan dokumentasi & Sandbox; Production menunggu penyelesaian item berstatus non-Ready di bawah).

---

## 1. Keamanan (Security)

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Pemisahan secret server vs `NEXT_PUBLIC_*` (`lib/env.js`, `server-only`) | **Ready** | `SUPABASE_SERVICE_ROLE_KEY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, dan `QUOTATION_TOKEN_SECRET` hanya dibaca di server. |
| Token publik 256-bit, lookup SHA-256, enkripsi AES-256-GCM | **Ready** | Token mentah selalu `NULL` di tabel `quotations` dan `invoices`. |
| Validasi masa berlaku token invoice terpusat (`410 TOKEN_EXPIRED`) | **Ready** | Seluruh 4 endpoint publik invoice & halaman `/invoice/[token]` melewati `lib/billing/invoice-service.js`. |
| Header keamanan (`nosniff`, `SAMEORIGIN`, `no-referrer`, `noindex`) | **Ready** | Dikonfigurasi di [next.config.mjs](../../next.config.mjs). |
| Validasi input server-side dengan Zod | **Ready** | Seluruh endpoint publik, admin, dan webhook menggunakan schema di [validators.js](../../lib/billing/validators.js). |
| `.env.local` masuk `.gitignore` dan tidak ada secret di repo/docs | **Ready** | Diverifikasi melalui audit Phase 5. |
| Konfigurasi `Content-Security-Policy` (CSP) opsional | **Belum dikonfigurasi** | Jika diaktifkan, wajib mengizinkan domain Midtrans Snap (`app.midtrans.com` / `app.sandbox.midtrans.com`). |
| Rate limiting terdistribusi (Redis/edge WAF) | **Belum dikonfigurasi** | Saat ini menggunakan in-memory `Map` ([rate-limit.js](../../lib/http/rate-limit.js)) yang reset per cold start serverless. |

## 2. Database & Migration

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Urutan Migration `001`–`005` idempotent & non-destruktif | **Ready** | Teruji dan aktif di project Supabase dev. |
| RLS aktif pada seluruh 16 tabel | **Ready** | Terverifikasi live di dev (`anon` ditolak `42501` pada seluruh tabel sensitif). |
| `GRANT` / `REVOKE` least privilege per role (`004` & `005`) | **Ready** | `anon` hanya `SELECT` kategori aktif `service_categories`. |
| RPC `SECURITY DEFINER` (`next_document_number`, `respond_to_quotation`, `process_midtrans_webhook` 14 param) | **Ready** | `search_path` eksplisit; `EXECUTE` dibatasi sesuai role. |
| Pembuatan project Supabase **Production** terpisah | **Belum dikonfigurasi** | Saat ini hanya tersedia project dev berisi data uji. |
| Penerapan Migration `001`–`005` ke database Production | **Membutuhkan tindakan manual** | Ikuti [docs/supabase/setup-guide.md](../supabase/setup-guide.md). |
| Konfirmasi final rentang harga `service_categories` (`price_confirmed = true`) | **Membutuhkan tindakan manual** | Seluruh 11 kategori masih berstatus `price_confirmed = false`. |

## 3. Authentication & RBAC

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Login/logout admin, cookie refresh via `proxy.js` | **Ready** | Redirect `307` pada `/admin/*` dan `401` pada `/api/admin/*`. |
| Verifikasi `admin_profiles.is_active = true` & role (`owner`/`admin`) | **Ready** | Tidak ada registrasi admin publik dan tidak ada password default hardcoded. |
| Akun `owner` Production & kebijakan password kuat | **Membutuhkan tindakan manual** | Buat melalui Supabase Auth Production + insert `admin_profiles`. |
| Pengaturan Supabase Auth *Site URL* & *Redirect URLs* ke domain Production | **Belum dikonfigurasi** | Wajib diisi agar sesi/reset password mengarah ke domain HTTPS final. |

## 4. Payment Gateway (Midtrans)

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Integrasi Snap API & validasi nominal server-side (`remaining_idr`) | **Ready** | Tidak pernah mempercayai nominal dari browser. |
| Pengujian pembayaran Sandbox (DP QRIS & Pelunasan Bank Transfer) | **Ready** | Terverifikasi pada skenario uji Sandbox (total lunas 100%). |
| Perhitungan `partial_refund` bersih & full `refund` | **Ready** | Terverifikasi lewat unit test dan RPC Migration 005. |
| Aktivasi akun **Midtrans Production** & verifikasi dokumen bisnis | **Membutuhkan tindakan manual** | Memerlukan kelengkapan dokumen bisnis, rentang harga IDR, dan alur transaksi. |
| Pengisian `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` Production & `MIDTRANS_IS_PRODUCTION=true` | **Belum dikonfigurasi** | Isi hanya di scope **Production** Netlify setelah disetujui. |
| Aktivasi channel pembayaran Production (QRIS, VA, GoPay, dll.) | **Membutuhkan tindakan manual** | *Perlu konfirmasi* channel yang disetujui pada dashboard Midtrans Production. |

## 5. Webhook & Rekonsiliasi

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Verifikasi signature SHA-512 constant-time (`timingSafeEqual`) | **Ready** | Signature invalid ditolak `403` dan dicatat di `webhook_events`. |
| Idempotency atomik (`ON CONFLICT DO NOTHING` + `FOR UPDATE`) & anti-downgrade | **Ready** | Termasuk proteksi terminal `refund`, `partial_refund`, dan out-of-order. |
| Rekonsiliasi aman via Midtrans Status API (`POST /api/admin/transactions/[id]/reconcile`) | **Ready** | Berbagi `idempotency_key` identik dengan webhook agar tidak terjadi double-count. |
| Pendaftaran Payment Notification URL HTTPS (`https://<domain>/api/webhooks/midtrans`) | **Belum dikonfigurasi** | Daftarkan di Sandbox Staging maupun Production dashboard Midtrans. |
| Pengujian penerimaan webhook HTTPS otomatis dari server Midtrans | **Perlu pengujian tambahan** | Pengujian lokal memakai Status API reconciliation karena `localhost` tidak terjangkau Midtrans. |

## 6. Email & Notifikasi

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Berbagi tautan quotation & invoice via salin link + WhatsApp | **Ready** | Aktif di dashboard admin. |
| Notifikasi internal admin (`admin_notifications`) | **Ready** | Mencatat approval/rejection quotation, pembayaran diterima, refund, dan rekonsiliasi. |
| Integrasi provider email transaksional (Resend/SMTP) | **Belum dikonfigurasi** | Saat ini `emailSent: false` (UI jujur menginformasikan email belum terhubung). |

## 7. Logging & Audit Trail

| Item | Status | Catatan |
| :--- | :--- | :--- |
| `audit_logs`, `quotation_events`, `invoice_events`, `webhook_events` | **Ready** | Seluruh aksi penting admin dan webhook tercatat terstruktur. |
| Peninjauan berkala retensi log & payload `webhook_events` | **Membutuhkan tindakan manual** | Tetapkan jadwal pembersihan/arsip sesuai kebutuhan kepatuhan. |

## 8. Backup & Recovery

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Strategi backup & prosedur pemulihan terdokumentasi | **Ready** | Tersedia di [docs/supabase/setup-guide.md](../supabase/setup-guide.md). |
| Konfirmasi tier paket Supabase Production (Free vs Pro/PITR) | **Membutuhkan tindakan manual** | *Perlu konfirmasi.* Plan Free **tidak** memiliki backup otomatis; Pro menyediakan backup harian 7 hari + add-on PITR opsional. |
| Pengujian restore backup berkala (*restore drill*) | **Perlu pengujian tambahan** | Jadwalkan minimal sekali sebelum go-live transaksi bernilai besar. |

## 9. Monitoring & Observability

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Endpoint health check `GET /api/health` | **Ready** | Melaporkan status konfigurasi Supabase & mode Midtrans tanpa membocorkan secret. |
| Uptime monitor eksternal & alert webhook gagal / error 5xx | **Belum dikonfigurasi** | Disarankan memasang monitor uptime (mis. ke `/api/health`) dan memantau log Netlify Functions. |

## 10. Deployment & Domain (Netlify)

| Item | Status | Catatan |
| :--- | :--- | :--- |
| `netlify.toml` kompatibel Next.js 16 + `.nvmrc` Node `24` | **Ready** | Tanpa manual `@netlify/plugin-nextjs` maupun SPA fallback redirect. |
| Commit & push perubahan Phase 1–5 ke `FarrosIlman/cakra-labs` | **Membutuhkan tindakan manual** | Menunggu persetujuan pemilik repository. |
| Setup site Netlify, env vars per scope, dan custom domain HTTPS | **Belum dikonfigurasi** | Ikuti [docs/deployment/netlify-guide.md](netlify-guide.md). |
| Verifikasi Netlify Secrets Scanning terhadap `NEXT_PUBLIC_*` | **Perlu pengujian tambahan** | Diuji saat build pertama di Netlify. |

## 11. Pengujian End-to-End

| Item | Status | Catatan |
| :--- | :--- | :--- |
| Unit test otomatis (`npm test`) | **Ready** | **46/46 PASS** mencakup kalkulasi, RBAC, token, PDF, webhook, refund, rekonsiliasi, dan progres quotation. |
| Production build (`npm run build`) | **Ready** | **PASS** (Next.js 16.4.6 Turbopack, 61 route + `Proxy`). |
| Verifikasi visual manual dashboard admin di browser | **Perlu pengujian tambahan** | Lakukan cek visual `/admin/quotations`, detail quotation Lunas, `/admin/invoices`, `/admin/transactions` pada browser Anda. |
| Pengujian HTTPS Staging (webhook otomatis + skenario `pending`, `expire`, `duplicate`, `partial_refund`) | **Perlu pengujian tambahan** | Wajib lulus di Preview/Staging Netlify sebelum migrasi ke Production. |
| Smoke test 1 transaksi real nominal kecil di Production | **Membutuhkan tindakan manual** | Dilakukan hanya setelah Midtrans Production aktif & disetujui. |
