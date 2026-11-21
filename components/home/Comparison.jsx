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
                {"Redesain antarmuka, langkah demi langkah."}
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
                    "Tampilan awal memakai banyak aksen, sehingga judul dan tindakan utama kurang menonjol."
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
                    "Warna netral membantu informasi utama menonjol dengan satu warna aksen."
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
                    "Judul dan deskripsi diperjelas agar manfaat produk cepat dipahami."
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
                    "Tombol utama dan pratinjau produk mendapat ruang yang lebih jelas."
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
                    "Pratinjau memperlihatkan isi catatan, status tugas, dan progres dalam satu panel."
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
                    <span>{"NoteFlow"}</span>
                  </span>
                  <span className={"nf-links o"}>
                    <span>{"Features"}</span>
                    <span>{"Pricing"}</span>
                    <span>{"About"}</span>
                  </span>
                  <span className={"nf-navbtn o"}>{"Get started"}</span>
                  <div className={"nf-h o"}>
                    <span className={"w"}>
                      <span>{"Revolutionize"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Your"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span className={"nf-grad"}>{"Note-Taking"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Experience"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"✨"}</span>
                    </span>
                  </div>
                  <div className={"nf-p o"}>
                    <span className={"w"}>
                      <span>{"Unlock"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"the"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"power"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"of"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"AI-driven"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"productivity"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"with"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"our"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"cutting-edge,"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"seamless"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"and"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"intuitive"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"platform."}</span>
                    </span>
                  </div>
                  <div className={"nf-ctas o"}>
                    <span className={"nf-cta1"}>{"Get Started Free 🚀"}</span>
                    <span className={"nf-cta2"}>{"Learn More"}</span>
                  </div>
                  <div className={"nf-card o"} data-card={"0"}>
                    <b>{"⚡"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Lightning Fast"}</h4>
                        <p>
                          {
                            "Experience blazing fast performance like never before."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Fast"}</h4>
                        <p>
                          {"Opens in under a second, even with years of notes."}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"1"}>
                    <b>{"🔒"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Super Secure"}</h4>
                        <p>
                          {
                            "Your data is protected with enterprise-grade security."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Private"}</h4>
                        <p>
                          {
                            "Your notes stay on your devices unless you share them."
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"2"}>
                    <b>{"🎨"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Beautiful Design"}</h4>
                        <p>
                          {
                            "A stunning interface that you will absolutely love."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Plain"}</h4>
                        <p>{"Text first. No boards, no blocks, no setup."}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={"nf-layer nf-ring"} />
                <div className={"nf-layer nf-calm"}>
                  <div className="nf-finish" />
                  <span className={"nf-logo o"}>
                    <span className={"em"}>{"🚀"}</span>
                    <span>{"NoteFlow"}</span>
                  </span>
                  <span className={"nf-links o"}>
                    <span>{"Features"}</span>
                    <span>{"Pricing"}</span>
                    <span>{"About"}</span>
                  </span>
                  <span className={"nf-navbtn o"}>{"Get started"}</span>
                  <div className={"nf-h o"}>
                    <span className={"w"}>
                      <span>{"Revolutionize"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Your"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span className={"nf-grad"}>{"Note-Taking"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"Experience"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"✨"}</span>
                    </span>
                  </div>
                  <div className={"nf-p o"}>
                    <span className={"w"}>
                      <span>{"Unlock"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"the"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"power"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"of"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"AI-driven"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"productivity"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"with"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"our"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"cutting-edge,"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"seamless"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"and"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"intuitive"}</span>
                    </span>{" "}
                    <span className={"w"}>
                      <span>{"platform."}</span>
                    </span>
                  </div>
                  <div className={"nf-ctas o"}>
                    <span className={"nf-cta1"}>{"Get Started Free 🚀"}</span>
                    <span className={"nf-cta2"}>{"Learn More"}</span>
                  </div>
                  <div className={"nf-card o"} data-card={"0"}>
                    <b>{"⚡"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Lightning Fast"}</h4>
                        <p>
                          {
                            "Experience blazing fast performance like never before."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Fast"}</h4>
                        <p>
                          {"Opens in under a second, even with years of notes."}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"1"}>
                    <b>{"🔒"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Super Secure"}</h4>
                        <p>
                          {
                            "Your data is protected with enterprise-grade security."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Private"}</h4>
                        <p>
                          {
                            "Your notes stay on your devices unless you share them."
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={"nf-card o"} data-card={"2"}>
                    <b>{"🎨"}</b>
                    <div className={"nf-card-t"}>
                      <div className={"nf-ct-o"}>
                        <h4>{"Beautiful Design"}</h4>
                        <p>
                          {
                            "A stunning interface that you will absolutely love."
                          }
                        </p>
                      </div>
                      <div className={"nf-ct-n"}>
                        <h4>{"Plain"}</h4>
                        <p>{"Text first. No boards, no blocks, no setup."}</p>
                      </div>
                    </div>
                  </div>
                  <span className={"nf-logo n"}>
                    <i className={"nf-mark"} />
                    <span>{"Noteflow"}</span>
                  </span>
                  <span className={"nf-links n"}>
                    <span>{"Features"}</span>
                    <span>{"Pricing"}</span>
                    <span>{"About"}</span>
                  </span>
                  <span className={"nf-signin"}>{"Sign in"}</span>
                  <span className={"nf-navbtn n"}>{"Get started"}</span>
                  <div className={"nf-col"}>
                    <div className="nf-h2">
                      {"Notes and checklists, in one place."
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
                      {"Capture ideas, turn them into tasks, and find both when you need them."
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
                      <span className={"nf-btn"}>{"Start writing"}</span>
                      <span className={"nf-link"}>{"See a sample note"}</span>
                    </div>
                    <div className={"nf-fine"}>{"Free for personal use."}</div>
                  </div>
                  <i className={"nf-tint"} />
                  <div className={"nf-doc"}>
                    <i className={"nf-doc-depth"} />
                    <div className={"nf-doc-meta"}>
                      <span>{"Workspace / Planning"}</span>
                      <span>{"Saved"}</span>
                    </div>
                    <div className={"nf-doc-title"}>{"Weekly review"}</div>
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
                          {"Ship onboarding copy"}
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
                          {"Review pricing page"}
                          <em />
                        </span>
                      </li>
                      <li>
                        <i />
                        <span>{"Call with Dana about Q3"}</span>
                      </li>
                    </ul>
                    <div className="nf-doc-progress">
                      <div>
                        <span>Progress</span>
                        <strong>2 of 3 done</strong>
                      </div>
                      <i />
                    </div>
                    <div className={"nf-tags"}>
                      <span>{"#planning"}</span>
                      <span>{"#weekly"}</span>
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
