const projectDetails = [
  ["Tujuan", "/guide#brief"],
  ["Audiens", "/guide#brief"],
  ["Konten", "/guide#rancangan"],
  ["Tenggat", "/guide#brief"],
  ["Anggaran", "/blog#biaya"],
  ["Referensi", "/changelog"],
];

const handoff = [
  [
    "Peluncuran",
    "Kami menyiapkan hasil untuk dipasang di domain atau platform yang disepakati.",
    "coffee-storefront",
  ],
  [
    "Serah terima",
    "Kami menjelaskan cara mengelola konten atau menjalankan fitur utama setelah peluncuran.",
    "margin",
  ],
];

export default function Support() {
  return (
    <section id="support" className="section" aria-labelledby="support-title">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow" data-enter="true">
            Proyek Anda
          </span>
          <h2 id="support-title" data-enter="true">
            Apa yang perlu disiapkan?
          </h2>
          <p data-enter="true">
            Tujuan, pengguna, dan fitur utama membantu menentukan lingkup
            pekerjaan. Anda bisa mulai dari gambaran kasar.
          </p>
          <div className="support-cta">
            <a href="#install" className="btn btn-dark">
              Siapkan brief
            </a>
          </div>
        </div>
        <div className="surface wall" data-enter="true">
          <div className="wall-head">
            <h3>Isi brief proyek</h3>
            <span>Informasi untuk memulai pembahasan</span>
          </div>
          <ul>
            {projectDetails.map(([label, href]) => (
              <li key={label}>
                <a href={href}>
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <h3 className="friends-label">Setelah pengerjaan</h3>
        <div className="cells friends">
          {handoff.map(([label, description, image]) => (
            <div key={label} className="friend">
              <a className="friend-top" href="/guide#peluncuran">
                <img
                  src={"/work/" + image + ".webp"}
                  alt=""
                  width="40"
                  height="40"
                  loading="lazy"
                />
                {label}
              </a>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
