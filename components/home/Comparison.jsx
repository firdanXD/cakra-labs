import { Fragment } from "react";

const menu = [
  ["Ringkasan", "M3 7.2 8 3l5 4.2V13H3V7.2Z"],
  ["Hunian", "M3 13V5l5-2v10M8 6.5h5V13M2 13h12"],
  ["Kunjungan", "M3 4.5h10v8.5H3zM3 7.5h10M6 3v3M10 3v3"],
  ["Lokasi", "M8 13.5S3.5 10 3.5 6.8a4.5 4.5 0 0 1 9 0C12.5 10 8 13.5 8 13.5Z"],
];

const stats = [
  ["Hunian tersimpan", "12", "+3"],
  ["Kunjungan", "4", "+1"],
  ["Hunian dilihat", "48", "+9"],
];

const visits = [
  ["Cakra Hills", "Sab, 10.00", "Terjadwal"],
  ["Cakra Park", "Min, 13.30", "Menunggu"],
  ["Cakra Lake", "Sen, 09.00", "Terjadwal"],
];

const curve =
  "M4 88C24 86 38 70 58 72S94 82 114 76s36-34 56-34 36 18 56 15 36-32 56-35 36-4 54-8";

// Pratinjau produk pada tampilan "Sesudah". Datanya contoh.
function ProductWindow() {
  return (
    <div className="nf-doc">
      <i className="nf-doc-depth" />
      <div className="nf-app">
        <div className="nf-rail">
          {menu.map(([label, path], index) => (
            <span key={label} data-on={index === 0 ? "" : undefined}>
              <svg viewBox="0 0 16 16" fill="none">
                <path
                  d={path}
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {label}
            </span>
          ))}
        </div>
        <div className="nf-main">
          <div className="nf-stats">
            {stats.map(([label, value, change]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
                <em>{change}</em>
              </div>
            ))}
          </div>
          <div className="nf-panels">
            <div className="nf-chart">
              <span>Hunian dilihat, 7 hari</span>
              <svg viewBox="0 0 340 104" fill="none">
                <defs>
                  <linearGradient id="nf-area" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#4cc4ff" stopOpacity=".38" />
                    <stop offset="1" stopColor="#4cc4ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path className="nf-grid" d="M0 20h340M0 60h340M0 100h340" />
                <path
                  className="nf-area"
                  d={curve + "V100H4Z"}
                  fill="url(#nf-area)"
                />
                <path className="nf-line" pathLength="1" d={curve} />
                <circle className="nf-dot" cx="336" cy="14" r="5" />
              </svg>
              <div className="nf-days">
                {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(
                  (day) => (
                    <span key={day}>{day}</span>
                  ),
                )}
              </div>
            </div>
            <div className="nf-rows">
              <span>Kunjungan berikutnya</span>
              {visits.map(([place, time, status]) => (
                <div className="nf-row" key={place}>
                  <p>
                    <strong>{place}</strong>
                    {time}
                  </p>
                  <em data-status={status}>{status}</em>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
                {"Dari halaman biasa ke SaaS modern."}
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
                    "Latar gelap dengan satu warna aksen membuat tombol utama menonjol."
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
                    "Judul singkat langsung menyebut manfaat produk."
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
                    "Dashboard produk tampil besar tepat di bawah ajakan mencoba."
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
                    "Metrik, grafik, dan status memperlihatkan cara kerja produk."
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
                    <span>{"Fitur"}</span>
                    <span>{"Harga"}</span>
                    <span>{"Panduan"}</span>
                  </span>
                  <span className={"nf-signin"}>{"Masuk"}</span>
                  <span className={"nf-navbtn n"}>{"Coba gratis"}</span>
                  <div className={"nf-col"}>
                    <span className="nf-pill">
                      <b>Baru</b> Jadwal kunjungan otomatis
                    </span>
                    <div className="nf-h2">
                      {"Temukan hunian dari satu dashboard."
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
                      {"Simpan pilihan, bandingkan lokasi, dan atur kunjungan di satu tempat."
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
                      <span className={"nf-btn"}>{"Mulai gratis"}</span>
                      <span className={"nf-link"}>{"Lihat demo"}</span>
                    </div>
                  </div>
                  <i className={"nf-tint"} />
                  <ProductWindow />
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
