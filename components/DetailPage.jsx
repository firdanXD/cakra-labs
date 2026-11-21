export default function DetailPage({ label, title, description, sections }) {
  return (
    <main className="sub">
      <div className="sub-grid">
        <div className="sub-main">
          <header className="sub-head">
            <span className="eyebrow">{label}</span>
            <h1>{title}</h1>
            <p>{description}</p>
            <div className="sub-head-actions">
              <a href="/#install" className="btn btn-dark">
                Mulai proyek
              </a>
            </div>
          </header>
          {sections.map(({ id, title, text, image, demo }) => (
            <section key={id} className="doc" id={id}>
              <h2>{title}</h2>
              <p>{text}</p>
              {demo && (
                <p>
                  <a
                    className="btn btn-dark"
                    href={demo}
                    target="_blank"
                    rel="noopener"
                  >
                    Buka demo <span aria-hidden="true">↗</span>
                    <span className="sr-only"> {title} di tab baru</span>
                  </a>
                </p>
              )}
              {image && (
                <img
                  src={"/work/" + image + ".webp"}
                  alt={"Contoh tampilan " + title.toLowerCase()}
                  width="1200"
                  height="694"
                  loading="lazy"
                />
              )}
            </section>
          ))}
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
