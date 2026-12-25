import { testimonials } from "@/components/testimonials";

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Stars() {
  return (
    <span className="quote-stars" role="img" aria-label="5 dari 5 bintang">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 1.6l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.2l-3.9 2.2.9-4.3-3.2-3 4.3-.5L8 1.6Z"
            fill="currentColor"
          />
        </svg>
      ))}
    </span>
  );
}

export default function Testimonials() {
  if (testimonials.length === 0) return null;

  return (
    <section
      id="testimoni"
      className="section"
      aria-labelledby="testimoni-title"
    >
      <div className="wrap-wide">
        <div className="section-head">
          <span
            className="eyebrow"
            data-enter="true"
            style={{ "--enter-i": "0" }}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M10 2.2l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7L10 2.2Z"
                fill="currentColor"
              />
            </svg>
            Testimoni
          </span>
          <h2
            id="testimoni-title"
            data-enter="true"
            style={{ "--enter-i": "1" }}
          >
            Kata mereka yang sudah bekerja bersama kami.
          </h2>
          <p data-enter="true" style={{ "--enter-i": "2" }}>
            Dari kedai kopi sampai tim operasional, ini pengalaman klien setelah
            proyek diluncurkan.
          </p>
        </div>

        <ul className="quotes">
          {testimonials.map(({ id, quote, name, role, project }, index) => (
            <li
              key={id}
              className="quote"
              data-enter="true"
              style={{ "--enter-i": 3 + (index % 3) }}
            >
              <div className="quote-top">
                <Stars />
                <span className="quote-tag">{project}</span>
              </div>
              <blockquote>
                <p>“{quote}”</p>
              </blockquote>
              <div className="quote-person">
                <span className="quote-avatar" aria-hidden="true">
                  {initials(name)}
                </span>
                <span>
                  <b>{name}</b>
                  <span>{role}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
