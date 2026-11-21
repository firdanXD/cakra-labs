const services = [
  [
    "Website bisnis",
    "Profil perusahaan dan layanan",
    "/work/cakra-house-preview.webp",
    "website",
  ],
  [
    "Toko online",
    "Katalog, pesanan, dan checkout",
    "/work/electova-preview.webp",
    "toko",
  ],
  [
    "Aplikasi web",
    "Portal, reservasi, dan alur kerja",
    "/mark.png",
    "aplikasi",
  ],
  ["Dashboard", "Laporan dan panel admin", "/mark.png", "dashboard"],
];

export default function Sponsors() {
  return (
    <section className="sponsors" aria-labelledby="sponsors-label">
      <div className="wrap">
        <h2 className="sponsors-label" id="sponsors-label">
          Layanan Cakra Labs
        </h2>
        <ul className="cells">
          {services.map(([name, description, image, id], index) => (
            <li key={id}>
              <a
                className="sponsor"
                href="/#directions"
                data-enter="true"
                style={{ "--enter-i": index + 2 }}
              >
                <img alt="" width="40" height="40" loading="lazy" src={image} />
                <span className="sponsor-name">{name}</span>
                <span className="sponsor-desc">{description}</span>
                <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path
                    d="M4.5 9.5 9.5 4.5M5.5 4.5h4v4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
