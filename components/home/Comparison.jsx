import { Fragment } from "react";

export default function Comparison() {
  return (
    <section
      className={"scene showcase"}
      data-scene={"before-after"}
      data-options={'{"hold":3,"phoneHold":1.3}'}
      aria-labelledby={"showcase-title"}
    >
      <div className={"scene-stage ba-stage"}>
        <div className={"ba-grid"}>
          <div className={"ba-side"}>
            <div className={"section-head"}>
              <span className={"eyebrow"} data-enter={"true"}>
                <svg viewBox={"0 0 20 20"} fill={"none"} aria-hidden={"true"}>
                  <rect
                    x={"1.5"}
                    y={"3"}
                    width={"17"}
                    height={"14"}
                    rx={"3.5"}
                    fill={"currentColor"}
                  />
                  <circle
                    cx={"4.5"}
                    cy={"5.9"}
                    r={".85"}
                    fill={"var(--cream)"}
                  />
                  <circle
                    cx={"6.8"}
                    cy={"5.9"}
                    r={".85"}
                    fill={"var(--cream)"}
                  />
                  <path
                    d={"M1.5 8.6h17"}
                    stroke={"var(--cream)"}
                    strokeWidth={"1"}
                    opacity={".55"}
                  />
                  <path
                    d={"m3.4 12.2 1-1 1 1 1-1 1 1"}
                    stroke={"var(--cream)"}
                    strokeWidth={"1.1"}
                    strokeLinecap={"round"}
                    strokeLinejoin={"round"}
                  />
                  <path
                    d={"M12.5 11.2h3.3M12.5 13.6h2.1"}
                    stroke={"var(--cream)"}
                    strokeWidth={"1.2"}
                    strokeLinecap={"round"}
                  />
                  <path
                    d={"M10 8.6V17"}
                    stroke={"var(--cream)"}
                    strokeWidth={"1.4"}
                  />
                  <path
                    d={"M10 .9v2.1M10 17v2.1"}
                    stroke={"currentColor"}
                    strokeWidth={"1.6"}
                    strokeLinecap={"round"}
                  />
                  <circle cx={"10"} cy={"13"} r={"2.3"} fill={"var(--cream)"} />
                  <circle cx={"10"} cy={"13"} r={"1.1"} fill={"currentColor"} />
                </svg>
                {"Sebelum dan sesudah"}
              </span>
              <h2
                id={"showcase-title"}
                className={"h2"}
                data-enter={"true"}
                style={{ "--enter-i": "1" }}
              >
                {"Redesain landing page properti."}
              </h2>
            </div>
            <ol
              className={"ba-steps"}
              data-enter={"true"}
              style={{ "--enter-i": "2" }}
            >
              <li className={"ba-step"}>
                <span className={"ba-rail"} aria-hidden={"true"}>
                  <i />
                </span>
                <span className={"ba-title"}>{"Tampilan awal"}</span>
                <span className={"ba-desc"}>
                  {
                    "Judul umum dan beberapa tombol membuat langkah berikutnya kurang jelas."
                  }
                </span>
              </li>
              <li className={"ba-step"}>
                <span className={"ba-rail"} aria-hidden={"true"}>
                  <i />
                </span>
                <span className={"ba-title"}>{"Palet warna"}</span>
                <span className={"ba-desc"}>
                  {
                    "Palet netral menonjolkan informasi hunian dan tombol utama."
                  }
                </span>
              </li>
              <li className={"ba-step"}>
                <span className={"ba-rail"} aria-hidden={"true"}>
                  <i />
                </span>
                <span className={"ba-title"}>{"Tipografi"}</span>
                <span className={"ba-desc"}>
                  {
                    "Judul langsung menyebut jenis hunian yang ditawarkan."
                  }
                </span>
              </li>
              <li className={"ba-step"}>
                <span className={"ba-rail"} aria-hidden={"true"}>
                  <i />
                </span>
                <span className={"ba-title"}>{"Struktur halaman"}</span>
                <span className={"ba-desc"}>
                  {
                    "Ajakan berkunjung muncul di samping ringkasan hunian."
                  }
                </span>
              </li>
              <li className={"ba-step"}>
                <span className={"ba-rail"} aria-hidden={"true"}>
                  <i />
                </span>
                <span className={"ba-title"}>{"Detail akhir"}</span>
                <span className={"ba-desc"}>
                  {
                    "Ringkasan menyatukan denah, lokasi, dan jadwal kunjungan."
                  }
                </span>
              </li>
            </ol>
          </div>
          <div className={"ba-frame"}>
            <div className={"ba-screen"}>
              <div className={"nf"} aria-hidden={"true"}>
                <div className={"nf-layer nf-slop"}>
                  <span className={"nf-logo o"}>
                    <span className={"em"}>{"🚀"}</span>
                    <span>{"Cakra House"}</span>
                  </span>
                  <span className={"nf-links o"}>
                    <span>{"Hunian"}</span>
                    <span>{"Lokasi"}</span>
                    <span>{"Kontak"}</span>
                  </span>
                  <span className={"nf-navbtn o"}>{"Kunjungi"}</span>
                  <div className={"nf-h o"}>
                    <span className={"w"}>
                      <span>{"Temukan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Hunian"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span className={"nf-grad"}>{"Impian"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Anda"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"✨"}</span>
                    </span>
                  </div>
                  <div className={"nf-p o"}>
                    <span className={"w"}>
                      <span>{"Jelajahi"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"berbagai"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"pilihan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"rumah"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"modern"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"untuk"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"keluarga"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"dengan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"ruang"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"nyaman"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"dan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"akses"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"mudah."}</span>
                    </span>
                  </div>
                  <div className={"nf-ctas o"}>
                    <span className={"nf-cta1"}>{"Get Started Free 🚀"}</span>
                    <span className={"nf-cta2"}>{"Info Lengkap"}</span>
                  </div>
                  <div className={"nf-card o"} data-card={"0"}>
                    <b>{"⚡"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Lokasi Strategis"}</h4>
                        <p>
                          {
                            "Temukan hunian dekat berbagai fasilitas."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Lokasi"}</h4>
                        <p>
                          {"Cek akses dan fasilitas di sekitar hunian."}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"1"}>
                    <b>{"🔒"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Hunian Nyaman"}</h4>
                        <p>
                          {
                            "Ruang nyaman untuk keseharian keluarga."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Ruang"}</h4>
                        <p>
                          {
                            "Tinjau denah dan pembagian ruang."
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"2"}>
                    <b>{"🎨"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Desain Modern"}</h4>
                        <p>
                          {
                            "Kenali desain rumah yang kami tawarkan."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Kunjungan"}</h4>
                        <p>{"Atur jadwal untuk melihat hunian."}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={"nf-layer nf-ring"} />
                <div className={"nf-layer nf-calm"}>
                  <div className="nf-finish" />
                  <span className={"nf-logo o"}>
                    <span className={"em"}>{"🚀"}</span>
                    <span>{"Cakra House"}</span>
                  </span>
                  <span className={"nf-links o"}>
                    <span>{"Hunian"}</span>
                    <span>{"Lokasi"}</span>
                    <span>{"Kontak"}</span>
                  </span>
                  <span className={"nf-navbtn o"}>{"Kunjungi"}</span>
                  <div className={"nf-h o"}>
                    <span className={"w"}>
                      <span>{"Temukan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Hunian"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span className={"nf-grad"}>{"Impian"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Anda"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"✨"}</span>
                    </span>
                  </div>
                  <div className={"nf-p o"}>
                    <span className={"w"}>
                      <span>{"Jelajahi"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"berbagai"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"pilihan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"rumah"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"modern"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"untuk"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"keluarga"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"dengan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"ruang"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"nyaman"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"dan"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"akses"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"mudah."}</span>
                    </span>
                  </div>
                  <div className={"nf-ctas o"}>
                    <span className={"nf-cta1"}>{"Get Started Free 🚀"}</span>
                    <span className={"nf-cta2"}>{"Info Lengkap"}</span>
                  </div>
                  <div className={"nf-card o"} data-card={"0"}>
                    <b>{"⚡"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Lokasi Strategis"}</h4>
                        <p>
                          {
                            "Temukan hunian dekat berbagai fasilitas."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Lokasi"}</h4>
                        <p>
                          {"Cek akses dan fasilitas di sekitar hunian."}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"1"}>
                    <b>{"🔒"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Hunian Nyaman"}</h4>
                        <p>
                          {
                            "Ruang nyaman untuk keseharian keluarga."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Ruang"}</h4>
                        <p>
                          {
                            "Tinjau denah dan pembagian ruang."
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"2"}>
                    <b>{"🎨"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Desain Modern"}</h4>
                        <p>
                          {
                            "Kenali desain rumah yang kami tawarkan."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Kunjungan"}</h4>
                        <p>{"Atur jadwal untuk melihat hunian."}</p>
                      </div>
                    </div>
                  </div>
                  <span className={"nf-logo n"}>
                    <i className={"nf-mark"} />
                    <span>{"Cakra House"}</span>
                  </span>
                  <span className={"nf-links n"}>
                    <span>{"Hunian"}</span>
                    <span>{"Lokasi"}</span>
                    <span>{"Kontak"}</span>
                  </span>
                  <span className={"nf-signin"}>{"Hubungi"}</span>
                  <span className={"nf-navbtn n"}>{"Kunjungi"}</span>
                  <div className={"nf-col"}>
                    <div className="nf-h2">
                      {"Hunian modern untuk keluarga."
                        .split(" ")
                        .map((word) => (
                          <Fragment key={word}>
                            <span className="w">
                              <span>{word}</span>
                            </span>{" "}
                          </Fragment>
                        ))}
                    </div>
                    <div className="nf-p2">
                      {"Lihat denah rumah, cek lokasinya, dan jadwalkan kunjungan."
                        .split(" ")
                        .map((word, index) => (
                          <Fragment key={index}>
                            <span className="w">
                              <span>{word}</span>
                            </span>{" "}
                          </Fragment>
                        ))}
                    </div>
                    <div className={"nf-ctas2"}>
                      <span className={"nf-btn"}>{"Jadwalkan kunjungan"}</span>
                      <span className={"nf-link"}>{"Lihat denah"}</span>
                    </div>
                    <div className={"nf-fine"}>{"Kunjungan dengan janji temu."}</div>
                  </div>
                  <i className={"nf-tint"} />
                  <div className={"nf-doc"}>
                    <i className={"nf-doc-depth"} />
                    <div className={"nf-doc-meta"}>
                      <span>{"Hunian / Tipe A"}</span>
                      <span>{"Tersedia"}</span>
                    </div>
                    <div className={"nf-doc-title"}>{"Detail hunian"}</div>
                    <ul>
                      <li className={"done"}>
                        <i>
                          <b />
                          <svg
                            width={"10"}
                            height={"10"}
                            viewBox={"0 0 10 10"}
                            fill={"none"}
                          >
                            <path
                              d={"m2 5.2 2 2 4-4.4"}
                              stroke={"#fff"}
                              strokeWidth={"1.6"}
                              strokeLinecap={"round"}
                              strokeLinejoin={"round"}
                            />
                          </svg>
                        </i>
                        <span>
                          {"Denah rumah"}
                          <em />
                        </span>
                      </li>
                      <li className={"done"}>
                        <i>
                          <b />
                          <svg
                            width={"10"}
                            height={"10"}
                            viewBox={"0 0 10 10"}
                            fill={"none"}
                          >
                            <path
                              d={"m2 5.2 2 2 4-4.4"}
                              stroke={"#fff"}
                              strokeWidth={"1.6"}
                              strokeLinecap={"round"}
                              strokeLinejoin={"round"}
                            />
                          </svg>
                        </i>
                        <span>
                          {"Lokasi dan akses"}
                          <em />
                        </span>
                      </li>
                      <li>
                        <i />
                        <span>{"Jadwal kunjungan"}</span>
                      </li>
                    </ul>
                    <div className="nf-doc-progress">
                      <div>
                        <span>Info hunian</span>
                        <strong>2 dari 3</strong>
                      </div>
                      <i />
                    </div>
                    <div className={"nf-tags"}>
                      <span>{"Rumah"}</span>
                      <span>{"Tipe A"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <span className={"ba-chip"} aria-hidden={"true"}>
              <b>{"Sebelum"}</b>
              <b>{"Tahap 1"}</b>
              <b>{"Tahap 2"}</b>
              <b>{"Tahap 3"}</b>
              <b>{"Sesudah"}</b>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
