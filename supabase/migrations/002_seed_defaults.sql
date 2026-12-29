-- Idempotent default seed for Cakra Labs business settings and service categories.
-- Note: Only starting prices referenced from existing components/pricing.js are pre-filled,
-- marked with price_confirmed = false until verified by the business owner in Admin Settings.
-- Unpriced/custom services intentionally leave starting_price_idr as NULL.

INSERT INTO public.business_settings (
  id,
  company_name,
  company_tagline,
  company_whatsapp,
  default_tax_enabled,
  default_tax_rate,
  default_dp_percentage,
  default_quotation_validity_days,
  default_quotation_terms,
  default_invoice_terms
)
VALUES (
  'default',
  'Cakra Labs',
  'Jasa pembuatan website dan aplikasi untuk bisnis',
  '6285181615314',
  false,
  0,
  30,
  14,
  'Penawaran berlaku sesuai tanggal masa berlaku. Harga akhir mengacu pada ruang lingkup pekerjaan yang tercantum. Perubahan ruang lingkup di luar penawaran akan dibahas melalui penawaran tambahan.',
  'Pembayaran dilakukan sesuai nominal dan jatuh tempo pada invoice ini melalui metode pembayaran resmi Midtrans yang tersedia pada tautan invoice.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.service_categories (
  slug,
  name,
  description,
  starting_price_idr,
  price_range_label,
  price_confirmed,
  estimated_duration,
  is_active,
  sort_order
)
VALUES
  (
    'landing-page-website',
    'Landing Page Website',
    'Satu halaman untuk kampanye, produk, atau acara.',
    500000,
    'Mulai Rp500.000 (menunggu konfirmasi rentang akhir)',
    false,
    '5-7 hari kerja',
    true,
    1
  ),
  (
    'company-profile-website',
    'Company Profile Website',
    'Website profil perusahaan dan layanan.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    2
  ),
  (
    'business-website',
    'Business Website',
    'Profil perusahaan dengan konten yang bisa dikelola sendiri.',
    3500000,
    'Mulai Rp3.500.000 (menunggu konfirmasi rentang akhir)',
    false,
    '2-3 minggu',
    true,
    3
  ),
  (
    'e-commerce-website',
    'E-Commerce Website',
    'Katalog, keranjang, checkout, dan pembayaran online.',
    7500000,
    'Mulai Rp7.500.000 (menunggu konfirmasi rentang akhir)',
    false,
    '4-6 minggu',
    true,
    4
  ),
  (
    'custom-website',
    'Custom Website',
    'Website dengan alur dan fitur khusus sesuai kebutuhan bisnis.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    5
  ),
  (
    'web-application',
    'Web Application',
    'Aplikasi berbasis web untuk pelanggan atau operasional internal.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    6
  ),
  (
    'admin-dashboard',
    'Admin Dashboard',
    'Panel admin untuk pengelolaan data, konten, dan laporan.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    7
  ),
  (
    'booking-system',
    'Booking System',
    'Sistem reservasi, jadwal, dan manajemen ketersediaan.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    8
  ),
  (
    'pos-business-management',
    'POS / Business Management System',
    'Aplikasi kasir, stok, transaksi, dan manajemen operasional bisnis.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    9
  ),
  (
    'custom-application',
    'Custom Application',
    'Pengembangan aplikasi khusus sesuai alur kerja bisnis.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    10
  ),
  (
    'other-digital-solutions',
    'Other Digital Solutions',
    'Integrasi API, automasi pekerjaan, redesain, atau kebutuhan digital lainnya.',
    NULL,
    'Berdasarkan penawaran (quotation)',
    false,
    NULL,
    true,
    11
  )
ON CONFLICT (slug) DO NOTHING;
