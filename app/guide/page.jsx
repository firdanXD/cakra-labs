import Link from "next/link";
import { whatsappUrl } from "@/components/whatsapp";

export const metadata = { title: "Proses Pengerjaan | Cakra Labs" };

const steps = [
  {
    id: "brief",
    title: "Bahas kebutuhan",
    text: "Ceritakan siapa yang akan memakai website atau aplikasi dan pekerjaan apa yang ingin dipermudah. Kita sepakati fitur prioritas, lingkup pekerjaan, dan perkiraan jadwal.",
    result: "Ringkasan kebutuhan dan lingkup proyek.",
  },
  {
    id: "rancangan",
    title: "Tinjau rancangan",
    text: "Kami menyusun struktur halaman dan alur pengguna. Anda meninjau rancangan dan memberi masukan sebelum pengembangan dimulai.",
    result: "Rancangan halaman dan alur yang disepakati.",
  },
  {
    id: "pengembangan",
    title: "Bangun dan coba fitur",
    text: "Kami mengembangkan halaman, fitur, dan integrasi sesuai lingkup proyek. Anda bisa mencoba alur utama melalui versi pratinjau.",
    result: "Versi pratinjau untuk ditinjau bersama.",
  },
  {
    id: "pengujian",
    title: "Uji sebelum peluncuran",
    text: "Kami memeriksa tampilan di HP dan desktop serta mencoba fungsi yang relevan, seperti formulir, checkout, atau hak akses. Temuan dibahas dan diperbaiki sebelum peluncuran.",
    result: "Versi yang sudah diuji untuk persetujuan akhir.",
  },
  {
    id: "peluncuran",
    title: "Luncurkan dan serahkan",
    text: "Kami menyiapkan peluncuran di domain atau platform yang disepakati, lalu menyerahkan akses dan menjelaskan cara mengelola hasilnya.",
    result:
      "Website atau aplikasi aktif, beserta akses dan panduan pengelolaan.",
  },
];

export default function Page() {
  return (
    <main className="sub project-process">
      <div className="wrap-wide">
        <header className="sub-head process-head">
          <span className="eyebrow">Proses pengerjaan</span>
          <h1>Dari kebutuhan sampai peluncuran</h1>
          <p>
            Ini alur pengerjaan website dan aplikasi bersama Cakra Labs,
            termasuk bagian yang Anda tinjau sebelum proyek lanjut.
          </p>
        </header>

        <div className="process-grid">
          <ol className="process-steps" aria-label="Tahapan proyek">
            {steps.map(({ id, title, text, result }, index) => (
              <li className="process-step" id={id} key={id}>
                <span className="process-step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{text}</p>
                  <p className="process-result">
                    <strong>Hasil tahap ini</strong> {result}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <nav className="process-index" aria-label="Lompat ke tahap">
            <p>Tahapan proyek</p>
            <ol>
              {steps.map(({ id, title }) => (
                <li key={id}>
                  <a href={"#" + id}>{title}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <section className="process-next" aria-labelledby="process-next-title">
          <div>
            <h2 id="process-next-title">Sudah punya gambaran proyek?</h2>
            <p>Kirim tujuan, fitur utama, dan tenggat jika sudah ada.</p>
          </div>
          <div className="process-actions">
            <a className="btn btn-dark" href={whatsappUrl}>
              Konsultasi via WhatsApp
            </a>
            <Link className="link" href="/#install">
              Lihat contoh pesan
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
