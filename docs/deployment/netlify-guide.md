# Panduan Deployment Netlify — Cakra Labs

Panduan bertahap untuk men-deploy aplikasi **Cakra Labs** (Next.js `16.4.6` App Router, React `19.3.1`, JavaScript/JSX) ke **Netlify** dengan pemisahan yang jelas antara environment **Development**, **Preview/Staging**, dan **Production**.

> **Catatan keamanan:** Dokumen ini tidak berisi credential asli. Jangan pernah melakukan commit file `.env.local` atau menampilkan nilai secret di log build.

---

## 1. Pemisahan Environment

| Aspek | Development (Lokal) | Preview / Staging | Production |
| :--- | :--- | :--- | :--- |
| URL aplikasi | `http://localhost:3000` | `https://<branch>--<site>.netlify.app` | `https://<domain-production>` |
| Sumber env | `.env.local` | Netlify Environment Variables (scope: *Deploy Previews* / *Branch deploys*) | Netlify Environment Variables (scope: *Production*) |
| Project Supabase | Project dev (`<project-ref-dev>`) | Project staging/dev (terpisah dari prod) | Project production terpisah |
| Mode Midtrans | Sandbox (`MIDTRANS_IS_PRODUCTION=false`) | Sandbox (`MIDTRANS_IS_PRODUCTION=false`) | Production (`MIDTRANS_IS_PRODUCTION=true`) |
| Webhook URL | Tidak dapat dijangkau langsung (pakai tunnel HTTPS atau tombol **Sinkronkan Midtrans**) | `https://<staging-domain>/api/webhooks/midtrans` | `https://<domain-production>/api/webhooks/midtrans` |
| Data bisnis | Data uji | Data uji | Data pelanggan asli |

---

## 2. Kompatibilitas Next.js 16 dengan Netlify

Repository ini sudah sesuai dengan arsitektur adapter Next.js modern Netlify (berbasis OpenNext):

- **[netlify.toml](../../netlify.toml):**
  ```toml
  [build]
    command = "npm run build"
    publish = ".next"
  ```
- **Tidak perlu** menambahkan `[[plugins]] package = "@netlify/plugin-nextjs"` secara manual di `netlify.toml` maupun memasang paket tersebut di `package.json`, karena Netlify otomatis menyuntikkan dan memperbarui adapter runtime yang sesuai untuk Next.js 13.5–16+. *(Perlu konfirmasi di UI Netlify setelah site terhubung agar tidak ada pin versi plugin lama.)*
- **Jangan** menambahkan redirect SPA fallback (`/* /index.html 200`) atau file `_redirects` global yang menimpa route App Router dan `/api/*`.
- **[proxy.js](../../proxy.js):** Menggunakan konvensi proxy Next.js 16 dengan `matcher: ["/admin/:path*"]`. Modul yang diimpor ringan (`next/server`, `@supabase/ssr`, `@/lib/env`), sehingga tidak mengintersepsi halaman marketing, token publik, maupun webhook Midtrans.
- **Node.js Version:** File [.nvmrc](../../.nvmrc) menetapkan Node **`24`** dan [package.json](../../package.json) menetapkan `engines.node >= 22`. Pastikan Netlify Build Settings menggunakan Node `24` (otomatis terbaca dari `.nvmrc`).
- **PDF Generation:** Menggunakan `pdf-lib` murni JavaScript (tanpa Chromium/Puppeteer), sehingga kompatibel di Netlify Functions.
- **Security Headers:** Dikonfigurasi di [next.config.mjs](../../next.config.mjs) (`nosniff`, `SAMEORIGIN`, `Permissions-Policy`, serta `Referrer-Policy: no-referrer` dan `X-Robots-Tag: noindex, nofollow` pada `/admin/*`, `/quotation/*`, `/invoice/*`, `/payment/*`).
- **Keterbatasan Serverless Rate Limit:** [rate-limit.js](../../lib/http/rate-limit.js) sudah membaca header `x-nf-client-connection-ip` milik Netlify, tetapi penyimpanan bucket masih *in-memory* per instance (akan reset saat cold start/scale-out). Untuk trafik tinggi, kombinasikan dengan proteksi rate limit/WAF di edge Netlify atau store terdistribusi.

---

## 3. Langkah Deployment Bertahap

### Langkah 1 — Pastikan Repository GitHub Siap
1. Remote target repository adalah fork milik Anda: `https://github.com/FarrosIlman/cakra-labs.git`.
2. Pastikan seluruh perubahan Phase 1–5 sudah ditinjau, lulus `npm test` dan `npm run build`, serta tidak ada file rahasia yang ikut ter-stage (`.env.local` harus tetap terabaikan di [.gitignore](../../.gitignore)).
3. Push ke branch utama repository hanya setelah disetujui oleh pemilik repository.

### Langkah 2 — Hubungkan Repository ke Netlify
1. Login ke [Netlify Dashboard](https://app.netlify.com/).
2. Pilih **Add new site → Import an existing project → GitHub**.
3. Pilih repository `FarrosIlman/cakra-labs`.
4. Verifikasi pengaturan build:
   - **Branch to deploy:** `main` *(sesuaikan bila branch utama berbeda — perlu konfirmasi)*.
   - **Build command:** `npm run build`
   - **Publish directory:** `.next`
   - **Node version:** `24` (otomatis dari `.nvmrc`).
5. **Jangan** mengklik *Deploy site* sebelum Environment Variables terisi lengkap.

### Langkah 3 — Atur Environment Variables di Netlify

Buka **Site configuration → Environment variables**, lalu tambahkan variabel sesuai [`.env.example`](../../.env.example) dan [lib/env.js](../../lib/env.js). Bedakan scope **Deploy Previews / Branch deploys** vs **Production**:

| Variabel | Scope | Sifat | Nilai / Keterangan |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Per scope | Publik | URL HTTPS final tanpa trailing slash (mis. `https://<domain-production>`). |
| `NEXT_PUBLIC_COMPANY_NAME` | All | Publik | `Cakra Labs` |
| `NEXT_PUBLIC_COMPANY_EMAIL` | All | Publik | Email bisnis resmi (opsional; fallback ke `business_settings`). |
| `NEXT_PUBLIC_COMPANY_WHATSAPP` | All | Publik | Nomor WhatsApp format `628...`. |
| `NEXT_PUBLIC_COMPANY_ADDRESS` | All | Publik | Alamat bisnis resmi (opsional; fallback ke `business_settings`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Per scope | Publik | `https://<project-ref>.supabase.co` sesuai environment. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Per scope | Publik | Publishable key (`sb_publishable_...`) atau legacy anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Per scope | **Secret (Server-only)** | Secret key (`sb_secret_...`). Tandai *Contains secret values* di Netlify. |
| `QUOTATION_TOKEN_SECRET` | Per scope | **Secret (Server-only)** | String acak minimal 32 karakter untuk enkripsi AES-256-GCM tautan quotation/invoice. |
| `MIDTRANS_SERVER_KEY` | Per scope | **Secret (Server-only)** | Sandbox key di Preview/Staging; Production key hanya di Production. |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Per scope | Publik | Sandbox client key di Preview/Staging; Production client key hanya di Production. |
| `MIDTRANS_IS_PRODUCTION` | Per scope | **Server-only** | `false` di Preview/Staging; `true` hanya di Production setelah aktivasi disetujui. |

> **Peringatan Penting:**
> - **Jangan** mengganti `QUOTATION_TOKEN_SECRET` setelah ada quotation atau invoice yang terkirim. Mengubahnya membuat tombol *Salin Tautan* di admin gagal mendekripsi tautan lama (harus *Buat Ulang Tautan*).
> - **Jangan** pernah memberi prefiks `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY`, `QUOTATION_TOKEN_SECRET`, `MIDTRANS_SERVER_KEY`, atau `MIDTRANS_IS_PRODUCTION`.

### Langkah 4 — Penanganan Aman Netlify Secrets Scanning
Jika Netlify Secrets Controller mem-flag build karena nilai variabel publik (`NEXT_PUBLIC_*`) terdeteksi di bundle client `.next`:
1. Pastikan yang ter-flag benar-benar **hanya** variabel publik (mis. `NEXT_PUBLIC_SUPABASE_ANON_KEY` atau `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`) dan **bukan** secret server.
2. Jika benar false-positive pada variabel publik, tambahkan `SECRETS_SCAN_OMIT_KEYS` di Environment variables Netlify berisi nama key publik yang bersangkutan saja (dipisahkan koma).
3. **Jangan** mengatur `SECRETS_SCAN_ENABLED=false`, karena itu mematikan seluruh perlindungan kebocoran secret server.
4. Setelah menyimpan perubahan env, pilih **Trigger deploy → Clear cache and deploy site**.

### Langkah 5 — Konfigurasi Supabase, Domain, HTTPS & Midtrans
1. **Supabase Auth URL:** Pada project Supabase target, atur **Authentication → URL Configuration** agar *Site URL* dan *Redirect URLs* mencakup domain HTTPS Netlify. Lihat [panduan setup Supabase](../supabase/setup-guide.md).
2. **Domain & HTTPS:** Tambahkan custom domain pada **Domain management**, arahkan DNS sesuai instruksi Netlify, dan pastikan sertifikat TLS/HTTPS aktif otomatis.
3. **Midtrans Webhook URL:**
   - Pada Preview/Staging (Sandbox): daftarkan `https://<staging-domain>/api/webhooks/midtrans` di Midtrans Dashboard Sandbox. Lihat [webhook-setup.md](../midtrans/webhook-setup.md).
   - Pada Production: ikuti [production-setup.md](../midtrans/production-setup.md) **hanya setelah** Staging lulus pengujian end-to-end dan akun Midtrans Production diaktifkan.

---

## 4. Verifikasi Pasca-Deployment

Jalankan pengecekan berikut segera setelah deploy selesai (tanpa membuat transaksi pembayaran otomatis di Production):

1. `GET https://<domain>/api/health` → HTTP `200`, pastikan `supabaseConfigured: true`, `midtransConfigured: true`, dan `midtransMode` sesuai environment (`"sandbox"` di Staging, `"production"` di Production).
2. `GET https://<domain>/api/services` → HTTP `200`, mengembalikan kategori layanan aktif.
3. Buka `/`, `/guide`, `/changelog`, `/blog`, `/docs`, `/request-quote`, dan salah satu `/demo/*.html` → pastikan tampilan dan aset statis berjalan normal.
4. Buka `/admin/invoices` tanpa sesi → HTTP `307` redirect ke `/admin/login`.
5. Buka `GET /api/admin/invoices` tanpa sesi → HTTP `401 UNAUTHORIZED`.
6. Buka `POST /api/webhooks/midtrans` dengan payload kosong `{}` → HTTP `400 VALIDATION_ERROR` (memastikan webhook tidak menuntut sesi admin dan server key terbaca).
7. Verifikasi header respons pada `/admin/login`, `/invoice/<token>`, dan `/quotation/<token>` memuat `Referrer-Policy: no-referrer` dan `X-Robots-Tag: noindex, nofollow`.
8. Pada Staging/Sandbox, jalankan 1 siklus uji penuh (inquiry → quotation → approve → invoice → Midtrans Snap → webhook HTTPS otomatis masuk ke `webhook_events`).

---

## 5. Prosedur Rollback

1. **Rollback Aplikasi (Instan):**
   - Buka **Netlify Dashboard → Deploys**.
   - Pilih deploy stabil sebelumnya.
   - Klik **Publish deploy**. Lalu lintas kembali ke build sebelumnya dalam hitungan detik.
2. **Rollback Environment Variables:**
   - Perubahan environment variable hanya berlaku setelah deploy baru dijalankan. Setelah mengembalikan nilai env, lakukan **Clear cache and deploy site** atau publish ulang deploy yang sesuai.
3. **Database:**
   - Migration `001`–`005` bersifat aditif dan non-destruktif; jangan pernah menjalankan `DROP TABLE` atau menghapus data saat rollback aplikasi. Jika terjadi insiden database, ikuti prosedur backup/recovery di [docs/supabase/setup-guide.md](../supabase/setup-guide.md).
4. **Selama Insiden Pembayaran:**
   - Webhook Midtrans bersifat idempotent dan aman di-retry. Setelah layanan pulih, admin dapat menggunakan tombol **Sinkronkan Midtrans** pada `/admin/transactions` untuk merekonsiliasi transaksi yang tertunda.

---

## 6. Referensi Resmi

- [Netlify Next.js Overview (OpenNext Adapter)](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Netlify Secrets Controller & Scanning](https://docs.netlify.com/configure-builds/environment-variables/#secrets-controller)
- [Next.js 16 `proxy.js` Convention](https://nextjs.org/docs/app/getting-started/proxy)
