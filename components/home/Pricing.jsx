import Link from "next/link";
import { plans, customPlan, planIncludes } from "@/components/pricing";
import { createWhatsappUrl } from "@/components/whatsapp";

function Check() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m3.5 8.4 2.9 2.8 6.1-6.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8h9.5M8.5 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Pricing() {
  return (
    <section id="harga" className="section" aria-labelledby="harga-title">
      <div className="wrap-wide">
        <div className="section-head">
          <span
            className="eyebrow"
            data-enter="true"
            style={{ "--enter-i": "0" }}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M2.5 4.5A2 2 0 0 1 4.5 2.5h5.2c.5 0 1 .2 1.4.6l6.3 6.3a2 2 0 0 1 0 2.8l-5.2 5.2a2 2 0 0 1-2.8 0L3.1 11.1c-.4-.4-.6-.9-.6-1.4V4.5Z"
                fill="currentColor"
              />
              <circle cx="6.6" cy="6.6" r="1.5" fill="var(--cream)" />
            </svg>
            Harga
          </span>
          <h2 id="harga-title" data-enter="true" style={{ "--enter-i": "1" }}>
            Paket yang jelas sejak awal.
          </h2>
          <p data-enter="true" style={{ "--enter-i": "2" }}>
            Pilih titik awal yang paling dekat dengan kebutuhan Anda. Angka di
            bawah merupakan estimasi awal; harga akhir ditetapkan pada dokumen
            quotation sesuai ruang lingkup yang disepakati.
          </p>
        </div>

        <ul className="plans">
          {plans.map((plan, index) => (
            <li
              key={plan.id}
              className="plan"
              data-featured={plan.featured ? "true" : undefined}
              data-enter="true"
              style={{ "--enter-i": 3 + index }}
            >
              <div className="plan-head">
                <h3>{plan.name}</h3>
                {plan.featured && (
                  <span className="plan-badge">Paling dipilih</span>
                )}
              </div>
              <p className="plan-summary">{plan.summary}</p>
              <p className="plan-price">
                {plan.price ? (
                  <>
                    <span className="plan-from">Mulai</span>
                    <span className="plan-amount">
                      <small>Rp</small>
                      {plan.price}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="plan-from">Harga</span>
                    <span className="plan-amount plan-amount--custom">
                      {plan.priceLabel || "Berdasarkan Penawaran"}
                    </span>
                  </>
                )}
              </p>
              <p className="plan-duration">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle
                    cx="8"
                    cy="8"
                    r="6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M8 5v3.2l2 1.3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                {plan.duration
                  ? `Estimasi ${plan.duration}`
                  : plan.durationLabel || "Estimasi sesuai ruang lingkup"}
              </p>
              <Link
                className={
                  "btn plan-cta " + (plan.featured ? "btn-lime" : "btn-dark")
                }
                href={`/request-quote?service=${plan.serviceSlug}`}
              >
                Pilih {plan.name}
                <Arrow />
              </Link>
              <ul className="plan-features">
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check />
                    {feature}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <div
          className="plan-custom"
          data-enter="true"
          style={{ "--enter-i": "6" }}
        >
          <div>
            <h3>{customPlan.name}</h3>
            <p>{customPlan.text}</p>
          </div>
          <div className="plan-custom-actions">
            <Link className="btn btn-dark" href="/request-quote">
              Ajukan Penawaran
              <Arrow />
            </Link>
            <a
              className="btn btn-light"
              href={createWhatsappUrl(
                "Halo Cakra Labs, saya ingin konsultasi tentang aplikasi atau sistem custom.",
              )}
            >
              Minta via WhatsApp
            </a>
          </div>
        </div>

        <ul className="plan-includes" aria-label="Termasuk di semua paket">
          {planIncludes.map((item) => (
            <li key={item}>
              <Check />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
