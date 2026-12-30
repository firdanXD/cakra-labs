import Link from "next/link";
import { whatsappUrl } from "@/components/whatsapp";

export const metadata = {
  title: "Syarat & Ketentuan | Cakra Labs",
  description:
    "Syarat dan ketentuan layanan, alur quotation dan invoice, pembayaran online melalui Midtrans, kebijakan pembatalan/refund, serta kebijakan privasi Cakra Labs.",
};

const sections = [
  {
    id: "ketentuan-penggunaan",
    title: "1. Ketentuan Penggunaan & Ruang Lingkup",
    paragraphs: [
      "Situs web Cakra Labs disediakan bagi Anda dengan syarat bahwa Anda menyetujui seluruh syarat, ketentuan, pemberitahuan, serta ketentuan tambahan yang berlaku pada halaman layanan, dokumen quotation, maupun invoice resmi Cakra Labs.",
      "Dengan mengakses situs ini, mengirimkan permintaan penawaran (/request-quote), menyetujui quotation, atau melakukan pembayaran invoice, Anda menyatakan telah membaca, memahami, dan menyetujui Syarat & Ketentuan ini. Apabila Anda tidak menyetujui ketentuan ini, mohon hentikan penggunaan situs dan layanan kami.",
    ],
  },
  {
    id: "perubahan-ketentuan",
    title: "2. Perubahan Situs, Harga, dan Ketentuan",
    paragraphs: [
      "Cakra Labs berhak mengubah, memperbarui, atau menghentikan sebagian isi situs, informasi layanan, harga awal, maupun Syarat & Ketentuan ini sewaktu-waktu sesuai kebutuhan operasional.",
      "Apabila terjadi kesalahan pencantuman harga yang bersifat teknis pada situs, Cakra Labs berhak meninjau ulang atau menolak pesanan yang belum dikonfirmasi melalui quotation resmi. Perubahan ketentuan tidak berlaku surut terhadap proyek yang quotation-nya telah disetujui, kecuali disepakati bersama secara tertulis.",
    ],
  },
  {
    id: "deskripsi-layanan",
    title: "3. Deskripsi Layanan & Harga (IDR)",
    paragraphs: [
      "Cakra Labs menyediakan jasa pembuatan website, aplikasi berbasis web, dan solusi digital untuk kebutuhan bisnis. Seluruh penawaran dan tagihan resmi menggunakan mata uang Rupiah Indonesia (IDR):",
    ],
    bullets: [
      "Landing Page Website: mulai Rp500.000 (estimasi 5–7 hari kerja).",
      "Business Website: mulai Rp3.500.000 (estimasi 2–3 minggu).",
      "Layanan lainnya (E-Commerce Website, Company Profile Website, Custom Website, Web Application, Admin Dashboard, Booking System, POS / Business Management System, Custom Application, dan Other Digital Solutions): harga dan estimasi waktu pengerjaan ditetapkan berdasarkan penawaran (quotation) sesuai kebutuhan dan ruang lingkup proyek.",
    ],
    note: "Harga awal yang tercantum merupakan estimasi mulai dari, bukan harga maksimum maupun paket dengan ruang lingkup tanpa batas. Harga akhir selalu mengacu pada dokumen quotation resmi yang telah disepakati. Tampilan warna atau visual pada perangkat pengguna dapat sedikit berbeda tergantung kalibrasi layar masing-masing.",
  },
  {
    id: "pemesanan-quotation",
    title: "4. Pemesanan, Quotation, dan Pelaksanaan Proyek",
    paragraphs: [
      "Seluruh pemesanan jasa di Cakra Labs menggunakan model permintaan penawaran (quotation) agar biaya, ruang lingkup, dan jadwal terukur sesuai kebutuhan Anda.",
    ],
    bullets: [
      "Pengiriman formulir /request-quote tidak menimbulkan kewajiban pembayaran di awal dan akan menghasilkan nomor inquiry (INQ-YYYY-XXXX) untuk ditinjau oleh Cakra Labs.",
      "Penawaran harga resmi (quotation) berlaku selama 14 hari kalender sejak tanggal diterbitkan, kecuali dinyatakan lain dalam dokumen.",
      "Harga dan ruang lingkup pekerjaan mengikuti rincian yang tercantum pada quotation yang telah disetujui.",
      "Pengerjaan dimulai setelah quotation disetujui oleh klien dan pembayaran awal (DP) diterima sesuai kesepakatan.",
      "Perubahan kebutuhan atau penambahan fitur di luar ruang lingkup yang disepakati dapat memerlukan penyesuaian biaya dan waktu pengerjaan melalui kesepakatan tertulis tambahan.",
      "Klien bertanggung jawab menyediakan materi, konten, serta informasi yang diperlukan untuk pengerjaan proyek. Estimasi waktu pengerjaan dihitung berdasarkan kesepakatan dan kelengkapan materi dari klien.",
      "Hasil akhir proyek diserahkan sesuai ruang lingkup dan ketentuan yang telah disepakati setelah kewajiban pembayaran dipenuhi.",
      "Persetujuan quotation menjadi dasar dimulainya proses pengerjaan proyek.",
    ],
  },
  {
    id: "pembayaran-midtrans",
    title: "5. Invoice & Pembayaran Online (Midtrans)",
    paragraphs: [
      "Setiap pembayaran mengacu pada invoice resmi yang diterbitkan oleh Cakra Labs (INV-YYYY-XXXX) berdasarkan quotation yang telah disetujui atau kesepakatan proyek. Cakra Labs menggunakan Midtrans sebagai penyedia layanan payment gateway pihak ketiga untuk memproses pembayaran online.",
    ],
    bullets: [
      "Skema pembayaran mendukung Pembayaran Penuh (Full Payment), Uang Muka (Down Payment / DP), Pembayaran Bertahap (Termin / Milestone), dan Pelunasan (Final Payment) sesuai jadwal pembayaran pada quotation.",
      "Untuk pembayaran DP atau termin, setiap invoice merupakan bagian dari total nilai proyek yang telah disepakati dan harus dibayar melalui tautan invoice masing-masing agar tercatat dengan benar.",
      "Pembayaran dilakukan melalui tombol Bayar Sekarang pada tautan invoice resmi Cakra Labs. Pilihan metode pembayaran yang tersedia mengikuti aktivasi dan ketersediaan pada halaman pembayaran Midtrans saat transaksi dilakukan.",
      "Nominal tagihan ditetapkan oleh sistem invoice Cakra Labs dalam mata uang Rupiah (IDR). Pembayaran dianggap berhasil hanya setelah status transaksi terverifikasi oleh sistem pembayaran Cakra Labs berdasarkan notifikasi resmi dari Midtrans (bukan semata-mata tampilan redirect browser).",
      "Klien wajib melakukan pembayaran sebelum tanggal jatuh tempo yang tercantum pada invoice. Setiap perubahan nilai atau ruang lingkup proyek harus disepakati terlebih dahulu sebelum diterbitkan invoice penyesuaian.",
    ],
  },
  {
    id: "pembatalan-refund",
    title: "6. Pembatalan & Pengembalian Dana (Refund)",
    paragraphs: [
      "Karena layanan Cakra Labs merupakan jasa pengembangan digital yang dikerjakan secara khusus sesuai ruang lingkup proyek, setiap pengajuan pembatalan atau pengembalian dana ditinjau berdasarkan kondisi aktual proyek dan kesepakatan tertulis antara klien dan Cakra Labs:",
    ],
    bullets: [
      "Pengajuan pembatalan wajib disampaikan secara tertulis melalui WhatsApp resmi Cakra Labs (6285181615314) dengan menyertakan nomor quotation atau invoice terkait.",
      "Apabila proyek dibatalkan sebelum pengerjaan dimulai, penanganan pembayaran yang sudah diterima (jika ada) akan ditinjau dan disepakati secara tertulis bersama klien.",
      "Apabila proyek dibatalkan setelah pengerjaan dimulai, nilai pembayaran atas tahapan pekerjaan yang telah dilaksanakan maupun biaya pihak ketiga yang sudah dikeluarkan diperhitungkan secara proporsional sesuai bukti pengerjaan dan kesepakatan kedua pihak.",
      "Dalam hal terjadi pembayaran ganda atau kesalahan transaksi yang terverifikasi pada catatan transaksi Midtrans, klien dapat mengajukan pemeriksaan untuk penyesuaian atau pengembalian dana atas nominal kelebihan tersebut.",
      "Pengembalian dana yang telah disetujui secara tertulis akan diproses secara manual melalui mekanisme resmi Midtrans atau metode penyelesaian yang disepakati bersama. Waktu penerimaan dana mengikuti ketentuan bank atau penyedia metode pembayaran terkait.",
    ],
    note: "Persentase potongan atau batas waktu spesifik pengajuan pembatalan (jika berlaku pada proyek tertentu) akan dinyatakan secara tertulis pada dokumen quotation atau kesepakatan proyek masing-masing.",
  },
  {
    id: "hak-cipta",
    title: "7. Hak Cipta & Kekayaan Intelektual",
    paragraphs: [
      "Seluruh materi pada situs Cakra Labs—termasuk teks, rancangan visual, logo, ikon, dan kode sumber tampilan situs—adalah milik Cakra Labs dan dilindungi oleh hukum hak cipta yang berlaku di Republik Indonesia. Materi tersebut tidak boleh disalin, diperbanyak, atau didistribusikan ulang tanpa izin tertulis dari Cakra Labs.",
      "Untuk hasil proyek klien, hak penggunaan atau kepemilikan atas hasil kerja yang dibuat khusus bagi klien diserahkan sesuai ruang lingkup yang disepakati pada quotation setelah seluruh kewajiban pembayaran dipenuhi. Aset atau pustaka pihak ketiga (seperti font, framework open-source, atau layanan berlisensi) tetap tunduk pada lisensi masing-masing pemiliknya.",
    ],
  },
  {
    id: "komunikasi",
    title: "8. Komunikasi Elektronik",
    paragraphs: [
      "Dengan mengirimkan formulir permintaan penawaran, menyetujui quotation, atau menghubungi kami, Anda menyetujui bahwa Cakra Labs dapat menghubungi Anda melalui saluran komunikasi elektronik—terutama WhatsApp Bisnis resmi (6285181615314) maupun alamat email yang Anda cantumkan pada formulir—untuk keperluan peninjauan proyek, pengiriman tautan quotation dan invoice, tindak lanjut pembayaran, serta dukungan layanan.",
    ],
  },
  {
    id: "privasi",
    title: "9. Kebijakan Privasi",
    paragraphs: [
      "Cakra Labs berkomitmen mengelola data pribadi dan informasi proyek Anda secara bertanggung jawab. Berikut ringkasan cara kami menangani data Anda:",
    ],
    bullets: [
      "Pengumpulan data: kami mengumpulkan data yang Anda berikan secara sukarela melalui formulir /request-quote maupun komunikasi proyek (nama lengkap, email, nomor WhatsApp, nama bisnis/perusahaan, deskripsi kebutuhan proyek, fitur, tautan referensi, estimasi budget, dan target penyelesaian), serta data transaksi yang terkait dengan quotation dan invoice (nomor dokumen, nominal IDR, order ID, metode pembayaran, dan status transaksi dari Midtrans).",
      "Penggunaan data: data digunakan untuk meninjau kebutuhan proyek, menyusun quotation, menerbitkan invoice, memproses serta memverifikasi status pembayaran, dan berkomunikasi mengenai pelaksanaan proyek atau kendala pembayaran.",
      "Penyimpanan data: data permintaan, dokumen penagihan, dan riwayat transaksi disimpan pada infrastruktur basis data terkelola yang digunakan oleh Cakra Labs selama diperlukan untuk pelaksanaan proyek, pencatatan administrasi penagihan, dan pemenuhan kewajiban hukum yang berlaku.",
      "Perlindungan data: kami menerapkan langkah pengamanan teknis yang wajar, termasuk pembatasan akses dashboard admin hanya bagi akun admin aktif yang terautentikasi serta penggunaan tautan akses acak yang unik untuk halaman quotation dan invoice publik. Meskipun demikian, tidak ada sistem elektronik yang sepenuhnya bebas dari risiko, sehingga kami tidak dapat menjamin keamanan absolut atas transmisi internet di luar kendali wajar kami.",
      "Pengungkapan data: Cakra Labs tidak menjual atau menyewakan data pribadi Anda kepada pihak ketiga. Data hanya dibagikan sebatas yang diperlukan kepada Midtrans sebagai penyedia payment gateway untuk memproses pembayaran, penyedia infrastruktur hosting/basis data yang mendukung operasional layanan, atau pihak berwenang apabila diwajibkan oleh hukum yang berlaku.",
    ],
    note: "Kredensial sensitif pembayaran (seperti nomor kartu, PIN, atau OTP dompet digital) dimasukkan dan diproses langsung pada antarmuka pembayaran Midtrans sesuai ketentuan privasi dan keamanan Midtrans, serta tidak disimpan di server Cakra Labs.",
  },
  {
    id: "batasan-tanggung-jawab",
    title: "10. Ganti Rugi & Batasan Tanggung Jawab",
    paragraphs: [
      "Anda setuju untuk membebaskan Cakra Labs dari klaim pihak ketiga, kerugian, atau tuntutan hukum yang timbul akibat penyalahgunaan situs, pelanggaran Syarat & Ketentuan ini, maupun konten, materi, atau data yang Anda serahkan untuk digunakan dalam proyek yang melanggar hukum atau hak pihak ketiga.",
      "Informasi di situs ini disajikan untuk membantu calon klien memahami layanan kami. Cakra Labs tidak bertanggung jawab atas gangguan layanan pihak ketiga (termasuk penyedia hosting, domain, jaringan internet, bank, maupun payment gateway) yang berada di luar kendali wajar kami.",
    ],
  },
  {
    id: "hukum-berlaku",
    title: "11. Hukum yang Berlaku",
    paragraphs: [
      "Syarat & Ketentuan ini diatur dan ditafsirkan berdasarkan hukum yang berlaku di Negara Kesatuan Republik Indonesia. Setiap perselisihan yang timbul akan diupayakan penyelesaiannya secara musyawarah untuk mufakat terlebih dahulu sebelum menempuh jalur hukum yang berlaku.",
    ],
  },
  {
    id: "kontak",
    title: "12. Kontak & Pertanyaan",
    paragraphs: [
      "Untuk pertanyaan, masukan, permintaan pembatalan/refund, maupun pertanyaan terkait privasi data dan pembayaran, silakan hubungi Cakra Labs melalui kanal resmi berikut:",
    ],
    bullets: [
      "WhatsApp Bisnis Resmi: 6285181615314",
      "Formulir Permintaan Penawaran: halaman /request-quote pada situs Cakra Labs.",
    ],
    showActions: true,
  },
];

export default function TermsPage() {
  return (
    <main className="sub">
      <div className="sub-grid">
        <div className="sub-main">
          <header className="sub-head">
            <span className="eyebrow">Legal &amp; Privasi</span>
            <h1>Syarat &amp; Ketentuan Layanan</h1>
            <p>
              Ketentuan penggunaan situs, alur quotation dan invoice, pembayaran
              online melalui Midtrans, kebijakan pembatalan/refund, serta
              kebijakan privasi data klien di Cakra Labs.
            </p>
            <div className="sub-head-actions">
              <Link href="/request-quote" className="btn btn-dark">
                Ajukan penawaran
              </Link>
              <a href={whatsappUrl} className="btn btn-light">
                Hubungi WhatsApp
              </a>
            </div>
          </header>

          {sections.map((section) => (
            <section key={section.id} className="doc" id={section.id}>
              <h2>{section.title}</h2>
              {section.paragraphs?.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul
                  style={{
                    display: "grid",
                    gap: 8,
                    paddingLeft: 20,
                    marginTop: 10,
                    listStyle: "disc",
                    color: "var(--text)",
                    fontSize: 15.5,
                    lineHeight: 1.6,
                  }}
                >
                  {section.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
              {section.note && (
                <p style={{ marginTop: 10, color: "var(--text-2)" }}>
                  {section.note}
                </p>
              )}
              {section.showActions && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    marginTop: 14,
                  }}
                >
                  <a href={whatsappUrl} className="btn btn-dark">
                    Chat WhatsApp (6285181615314)
                  </a>
                  <Link href="/request-quote" className="btn btn-light">
                    Formulir Penawaran
                  </Link>
                </div>
              )}
            </section>
          ))}

          <section className="doc" aria-label="Pemberitahuan hukum">
            <p style={{ color: "var(--text-2)", fontSize: 14.5 }}>
              <strong>Pemberitahuan Hukum:</strong> Cakra Labs — Jasa pembuatan
              website dan aplikasi untuk bisnis. Berlaku efektif sejak{" "}
              <strong>29 Desember 2026</strong>. © 2026 Cakra Labs. Seluruh hak
              cipta dilindungi.
            </p>
          </section>
        </div>

        <nav className="toc" aria-label="Di halaman ini">
          <p className="toc-label">Di halaman ini</p>
          <ul>
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a href={"#" + id}>{title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
