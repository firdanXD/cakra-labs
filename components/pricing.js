// Harga "mulai dari". Sesuaikan angka dan fitur dengan penawaran Cakra Labs.
export const plans = [
  {
    id: "landing",
    serviceSlug: "landing-page-website",
    name: "Landing Page",
    summary: "Satu halaman untuk kampanye, produk, atau acara.",
    price: "500 rb",
    duration: "5–7 hari kerja",
    features: [
      "1 halaman responsif (HP dan desktop)",
      "Tombol WhatsApp dan formulir kontak",
      "SEO dasar dan kecepatan halaman",
      "2 kali putaran revisi",
    ],
  },
  {
    id: "bisnis",
    serviceSlug: "business-website",
    name: "Website Bisnis",
    summary: "Profil perusahaan dengan konten yang bisa Anda kelola sendiri.",
    price: "3,5 jt",
    duration: "2–3 minggu",
    featured: true,
    features: [
      "Hingga 6 halaman",
      "Panel untuk mengelola konten dan artikel",
      "Google Maps, Analytics, dan SEO on-page",
      "Bantuan setup domain dan hosting",
      "3 kali putaran revisi",
    ],
  },
  {
    id: "toko",
    serviceSlug: "e-commerce-website",
    name: "Toko Online",
    summary: "Katalog dan checkout untuk mulai berjualan online.",
    price: null,
    priceLabel: "Berdasarkan Penawaran",
    duration: null,
    durationLabel: "Estimasi sesuai ruang lingkup",
    features: [
      "Katalog produk dengan kategori dan filter",
      "Keranjang, checkout, dan ongkos kirim",
      "Integrasi pembayaran online",
      "Panel admin untuk produk dan pesanan",
      "3 kali putaran revisi",
    ],
  },
];

export const customPlan = {
  name: "Aplikasi & sistem custom",
  text: "Dashboard, portal pelanggan, sistem reservasi, kasir, atau automasi internal. Harga disusun setelah lingkup dan alur kerja dibahas.",
};

export const planIncludes = [
  "Desain khusus, bukan template",
  "Pengujian di HP dan desktop",
  "Panduan pengelolaan",
  "Dukungan 30 hari setelah peluncuran",
];
