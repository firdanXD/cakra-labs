import Link from "next/link";
import { whatsappUrl } from "@/components/whatsapp";
import { testimonials } from "@/components/testimonials";

const columns = [
  [
    "Layanan",
    [
      ["Jenis proyek", "/#directions"],
      ["Harga", "/#harga"],
      ["Ajukan penawaran", "/request-quote"],
      ...(testimonials.length ? [["Testimoni", "/#testimoni"]] : []),
    ],
  ],
  [
    "Informasi",
    [
      ["Proses pengerjaan", "/guide"],
      ["Contoh tampilan", "/changelog"],
      ["FAQ", "/blog"],
      ["Syarat & Ketentuan", "/terms"],
      ["Kebijakan Privasi", "/terms#privasi"],
    ],
  ],
];

export default function Footer() {
  return (
    <footer className="site-end">
      <div className="wrap-wide site-end-inner">
        <div className="site-end-grid">
          <div className="site-end-brand">
            <Link href="/" className="site-nav-brand">
              <img
                src="/mark.png"
                width="24"
                height="24"
                alt=""
                loading="lazy"
              />
              <span>Cakra Labs</span>
            </Link>
            <p>Jasa pembuatan website dan aplikasi untuk bisnis.</p>
            <a href={whatsappUrl} className="site-end-action">
              Hubungi via WhatsApp <span aria-hidden="true">↗</span>
            </a>
          </div>
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-end-legal">
          <p>© 2026 Cakra Labs</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
            <Link href="/terms">Syarat &amp; Ketentuan</Link>
            <Link href="/terms#privasi">Kebijakan Privasi</Link>
          </div>
        </div>
        <p className="site-end-wordmark" aria-hidden="true">
          Cakra Labs
        </p>
      </div>
    </footer>
  );
}
