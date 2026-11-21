export default function Features() {
  return (
    <section
      id={"how-it-works"}
      className={"section feats-section"}
      aria-labelledby={"features-title"}
    >
      <div className={"wrap"}>
        <div className={"section-head"}>
          <span
            className={"eyebrow"}
            data-enter={"true"}
            style={{ "--enter-i": "0" }}
          >
            <svg viewBox={"0 0 20 20"} fill={"none"} aria-hidden={"true"}>
              <path
                d={"M3.2 16.8 10.7 9.3"}
                stroke={"currentColor"}
                strokeWidth={"1.6"}
                strokeLinecap={"round"}
              />
              <path
                d={"m11.3 8.7 1.6-1.6"}
                stroke={"currentColor"}
                strokeWidth={"2.8"}
                strokeLinecap={"round"}
              />
              <path
                d={
                  "M15 1.6c.3 1.6 1.4 2.7 3 3-1.6.3-2.7 1.4-3 3-.3-1.6-1.4-2.7-3-3 1.6-.3 2.7-1.4 3-3z"
                }
                fill={"currentColor"}
              />
              <path
                d={
                  "M6.5 2.8c.2.9.9 1.6 1.8 1.8-.9.2-1.6.9-1.8 1.8-.2-.9-.9-1.6-1.8-1.8.9-.2 1.6-.9 1.8-1.8z"
                }
                fill={"currentColor"}
                opacity={".55"}
              />
              <circle
                cx={"16.4"}
                cy={"11.4"}
                r={".9"}
                fill={"currentColor"}
                opacity={".55"}
              />
            </svg>
            {"Layanan"}
          </span>
          <h2
            id={"features-title"}
            data-enter={"true"}
            style={{ "--enter-i": "1" }}
          >
            {"Desain, pengembangan, dan pengujian."}
          </h2>
          <p data-enter={"true"} style={{ "--enter-i": "2" }}>
            {
              "Kami menata konten, membangun fitur yang dibutuhkan, dan memeriksa hasilnya di perangkat yang digunakan pelanggan dan tim Anda."
            }
          </p>
        </div>
      </div>
      <div className={"wrap-wide feats"}>
        <article className={"feature feat is-peach"} data-story={"pictures"}>
          <div className={"feature-art"}>
            <div className={"fx"} aria-hidden={"true"}>
              <div className={"fx-bg"} />
              <div className={"fx-glow"} />
              <div className={"fx-rings"}>
                <i className={"fx-ring"} />
                <i className={"fx-ring fx-ring-2"} />
              </div>
              <i className={"fx-line fx-t"} />
              <i className={"fx-line fx-b"} />
              <i className={"fx-line fx-l"} />
              <i className={"fx-line fx-r"} />
              <i className={"fx-mark fx-m1"} />
              <i className={"fx-mark fx-m2"} />
              <i className={"fx-mark fx-m3"} />
              <i className={"fx-mark fx-m4"} />
            </div>
            <div className={"feat-float"}>
              <i className={"fx-sheet fx-s2"} aria-hidden={"true"} />
              <i className={"fx-sheet fx-s1"} aria-hidden={"true"} />
              <div className={"frag fs"} aria-hidden={"true"}>
                <div className={"frag-bar"}>
                  <span>{"assets.mjs"}</span>
                  <code>{"--license safe"}</code>
                </div>
                <div className={"fs-search"} data-replay={"true"}>
                  <svg
                    viewBox={"0 0 16 16"}
                    fill={"none"}
                    stroke={"currentColor"}
                    strokeWidth={"1.6"}
                    strokeLinecap={"round"}
                    aria-hidden={"true"}
                  >
                    <circle cx={"7"} cy={"7"} r={"4.6"} />
                    <path d={"m10.5 10.5 3 3"} />
                  </svg>
                  <span className={"fs-q"}>
                    <span className={"fs-q-text"}>
                      {"roasted coffee beans"}
                    </span>
                    <i className={"fs-caret"} />
                  </span>
                  <i className={"fs-progress"} />
                </div>
                <div className={"fs-body"} data-replay={"true"}>
                  <div className={"fs-row"}>
                    <span className={"fs-thumb"}>
                      <img
                        alt={""}
                        loading={"lazy"}
                        width={"64"}
                        height={"46"}
                        decoding={"async"}
                        style={{ color: "transparent" }}
                        src={"/work/thumb-green.webp"}
                      />
                    </span>
                    <span className={"fs-text"}>
                      <span className={"fs-title"}>
                        {"75 degrees green coffee"}
                      </span>
                      <span className={"fs-meta"}>
                        {"D. Bollinger, Wikimedia"}
                      </span>
                    </span>
                    <span className={"fs-chip"}>
                      {"CC BY-SA"}
                      <i className={"fs-ring"} />
                    </span>
                  </div>
                  <div className={"fs-row"}>
                    <span className={"fs-thumb"}>
                      <img
                        alt={""}
                        loading={"lazy"}
                        width={"64"}
                        height={"46"}
                        decoding={"async"}
                        style={{ color: "transparent" }}
                        src={"/work/thumb-roast.webp"}
                      />
                    </span>
                    <span className={"fs-text"}>
                      <span className={"fs-title"}>
                        {"385 degrees cinnamon roast coffee"}
                      </span>
                      <span className={"fs-meta"}>
                        {"D. Bollinger, Wikimedia"}
                      </span>
                    </span>
                    <span className={"fs-chip"}>
                      {"CC BY-SA"}
                      <i className={"fs-ring"} />
                    </span>
                  </div>
                  <div className={"fs-row"}>
                    <span className={"fs-thumb"}>
                      <img
                        alt={""}
                        loading={"lazy"}
                        width={"64"}
                        height={"46"}
                        decoding={"async"}
                        style={{ color: "transparent" }}
                        src={"/work/thumb-dropped.webp"}
                      />
                    </span>
                    <span className={"fs-text"}>
                      <span className={"fs-title"}>
                        {"440 degrees full city roast coffee"}
                      </span>
                      <span className={"fs-meta"}>
                        {"D. Bollinger, Wikimedia"}
                      </span>
                    </span>
                    <span className={"fs-chip"}>
                      {"CC BY-SA"}
                      <i className={"fs-ring"} />
                    </span>
                  </div>
                </div>
                <div className={"frag-foot fs-foot"} data-replay={"true"}>
                  <span className={"frag-ok"}>
                    <svg
                      viewBox={"0 0 16 16"}
                      fill={"none"}
                      stroke={"currentColor"}
                      strokeWidth={"1.8"}
                      strokeLinecap={"round"}
                      strokeLinejoin={"round"}
                      aria-hidden={"true"}
                    >
                      <path d={"m3.5 8.5 3 3 6-7"} />
                    </svg>
                    {"3 saved to assets/"}
                  </span>
                  <span>{"credits recorded"}</span>
                </div>
              </div>
            </div>
          </div>
          <div className={"feature-copy"}>
            <span
              className={"feat-label"}
              data-enter={"true"}
              style={{ "--enter-i": "0" }}
            >
              {"Desain website"}
            </span>
            <h3 data-enter={"true"} style={{ "--enter-i": "1" }}>
              {"Tampilkan produk dan layanan Anda"}
            </h3>
            <p data-enter={"true"} style={{ "--enter-i": "2" }}>
              {
                "Kami menyusun halaman, foto, dan informasi produk agar pengunjung mudah menemukan yang mereka cari."
              }
            </p>
            <code
              className={"feat-meta"}
              data-enter={"true"}
              style={{ "--enter-i": "3" }}
            >
              {"konten · foto · tata letak"}
            </code>
          </div>
        </article>
        <article className={"feature feat is-dark flip"} data-story={"inspect"}>
          <div className={"feature-art"}>
            <div className={"fx"} aria-hidden={"true"}>
              <div className={"fx-bg"} />
              <div className={"fx-glow"} />
              <div className={"fx-rings"}>
                <i className={"fx-ring"} />
                <i className={"fx-ring fx-ring-2"} />
              </div>
              <i className={"fx-line fx-t"} />
              <i className={"fx-line fx-b"} />
              <i className={"fx-line fx-l"} />
              <i className={"fx-line fx-r"} />
              <i className={"fx-mark fx-m1"} />
              <i className={"fx-mark fx-m2"} />
              <i className={"fx-mark fx-m3"} />
              <i className={"fx-mark fx-m4"} />
            </div>
            <div className={"feat-float"}>
              <i className={"fx-sheet fx-s2"} aria-hidden={"true"} />
              <i className={"fx-sheet fx-s1"} aria-hidden={"true"} />
              <div className={"frag fi"} aria-hidden={"true"}>
                <div className={"frag-bar"}>
                  <span>{"inspect.mjs"}</span>
                  <span className={"fi-widths"} data-replay={"true"}>
                    <code>{"1440"}</code>
                    <code>{"768"}</code>
                    <code>{"390"}</code>
                  </span>
                </div>
                <div className={"fi-body"} data-replay={"true"}>
                  <i className={"fi-scan"} />
                  <div className={"fi-row"}>
                    <span className={"fi-text"}>
                      <span className={"fi-id"}>
                        <code>{"few-pictures"}</code>
                        <i className={"fi-strike"} />
                      </span>
                      <span className={"fi-note"}>
                        {"Only 2 pictures on the page, it needs 4"}
                      </span>
                    </span>
                    <span className={"fi-chip"}>
                      <span className={"chip fail fi-was"}>{"FAIL"}</span>
                      <span className={"chip fi-fixed"}>
                        <svg
                          viewBox={"0 0 16 16"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.8"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                        >
                          <path d={"m3.5 8.5 3 3 6-7"} />
                        </svg>
                        {"Fixed"}
                      </span>
                    </span>
                  </div>
                  <div className={"fi-row"}>
                    <span className={"fi-text"}>
                      <span className={"fi-id"}>
                        <code>{"off-centre"}</code>
                        <i className={"fi-strike"} />
                      </span>
                      <span className={"fi-note"}>
                        {"Margins 140px left, 60px right at 1440"}
                      </span>
                    </span>
                    <span className={"fi-chip"}>
                      <span className={"chip fail fi-was"}>{"FAIL"}</span>
                      <span className={"chip fi-fixed"}>
                        <svg
                          viewBox={"0 0 16 16"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.8"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                        >
                          <path d={"m3.5 8.5 3 3 6-7"} />
                        </svg>
                        {"Fixed"}
                      </span>
                    </span>
                  </div>
                  <div className={"fi-row"}>
                    <span className={"fi-text"}>
                      <span className={"fi-id"}>
                        <code>{"edge-text"}</code>
                        <i className={"fi-strike"} />
                      </span>
                      <span className={"fi-note"}>
                        {"Text 10px from the edge at 390"}
                      </span>
                    </span>
                    <span className={"fi-chip"}>
                      <span className={"chip fail fi-was"}>{"FAIL"}</span>
                      <span className={"chip fi-fixed"}>
                        <svg
                          viewBox={"0 0 16 16"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.8"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                        >
                          <path d={"m3.5 8.5 3 3 6-7"} />
                        </svg>
                        {"Fixed"}
                      </span>
                    </span>
                  </div>
                  <div className={"fi-row"}>
                    <span className={"fi-text"}>
                      <span className={"fi-id"}>
                        <code>{"blank-gap"}</code>
                        <i className={"fi-strike"} />
                      </span>
                      <span className={"fi-note"}>
                        {"A 380px stretch holds nothing"}
                      </span>
                    </span>
                    <span className={"fi-chip"}>
                      <span className={"chip warn fi-was"}>{"WARN"}</span>
                      <span className={"chip fi-fixed"}>
                        <svg
                          viewBox={"0 0 16 16"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.8"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                        >
                          <path d={"m3.5 8.5 3 3 6-7"} />
                        </svg>
                        {"Fixed"}
                      </span>
                    </span>
                  </div>
                  <div className={"fi-row"}>
                    <span className={"fi-text"}>
                      <span className={"fi-id"}>
                        <code>{"off-centre"}</code>
                        <i className={"fi-strike"} />
                      </span>
                      <span className={"fi-note"}>
                        {"Margins differ by 24px at 768"}
                      </span>
                    </span>
                    <span className={"fi-chip"}>
                      <span className={"chip warn fi-was"}>{"WARN"}</span>
                      <span className={"chip fi-fixed"}>
                        <svg
                          viewBox={"0 0 16 16"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.8"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                        >
                          <path d={"m3.5 8.5 3 3 6-7"} />
                        </svg>
                        {"Fixed"}
                      </span>
                    </span>
                  </div>
                </div>
                <div className={"frag-foot fi-foot"} data-replay={"true"}>
                  <span className={"fi-swap fi-round"}>
                    <span className={"fi-a"}>{"Round 1"}</span>
                    <span className={"fi-b"}>{"Round 2"}</span>
                  </span>
                  <span className={"fi-swap fi-res"}>
                    <span className={"fi-a"}>{"3 FAIL, 2 WARN"}</span>
                    <span className={"fi-b"}>{"0 FAIL, 0 WARN"}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className={"feature-copy"}>
            <span
              className={"feat-label"}
              data-enter={"true"}
              style={{ "--enter-i": "0" }}
            >
              {"Pengujian"}
            </span>
            <h3 data-enter={"true"} style={{ "--enter-i": "1" }}>
              {"Uji website di beberapa ukuran layar"}
            </h3>
            <p data-enter={"true"} style={{ "--enter-i": "2" }}>
              {
                "Kami memeriksa navigasi, formulir, dan tata letak di desktop, tablet, dan ponsel sebelum peluncuran."
              }
            </p>
            <code
              className={"feat-meta"}
              data-enter={"true"}
              style={{ "--enter-i": "3" }}
            >
              {"desktop · tablet · ponsel"}
            </code>
          </div>
        </article>
        <article className={"feature feat is-dawn"} data-story={"app"}>
          <div className={"feature-art"}>
            <div className={"fx"} aria-hidden={"true"}>
              <div className={"fx-bg"} />
              <div className={"fx-glow"} />
              <div className={"fx-rings"}>
                <i className={"fx-ring"} />
                <i className={"fx-ring fx-ring-2"} />
              </div>
              <i className={"fx-line fx-t"} />
              <i className={"fx-line fx-b"} />
              <i className={"fx-line fx-l"} />
              <i className={"fx-line fx-r"} />
              <i className={"fx-mark fx-m1"} />
              <i className={"fx-mark fx-m2"} />
              <i className={"fx-mark fx-m3"} />
              <i className={"fx-mark fx-m4"} />
            </div>
            <div className={"feat-float"}>
              <i className={"fx-sheet fx-s2"} aria-hidden={"true"} />
              <i className={"fx-sheet fx-s1"} aria-hidden={"true"} />
              <div className={"frag fa"} aria-hidden={"true"}>
                <div className={"frag-bar"}>
                  <span>{"Overview"}</span>
                  <span>{"This week"}</span>
                </div>
                <div className={"fa-kpis"} data-replay={"true"}>
                  <div className={"fa-kpi"}>
                    <span>{"Orders"}</span>
                    <b>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"1"}
                          style={{ "--d": "1" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span>{","}</span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"2"}
                          style={{ "--d": "2" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"8"}
                          style={{ "--d": "8" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"4"}
                          style={{ "--d": "4" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                    </b>
                    <em>{"+6.2%"}</em>
                  </div>
                  <div className={"fa-kpi"}>
                    <span>{"Revenue"}</span>
                    <b>
                      <span>{"€"}</span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"3"}
                          style={{ "--d": "3" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"8"}
                          style={{ "--d": "8" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span>{"."}</span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"4"}
                          style={{ "--d": "4" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span>{"k"}</span>
                    </b>
                    <em>{"+3.1%"}</em>
                  </div>
                  <div className={"fa-kpi"}>
                    <span>{"Returns"}</span>
                    <b>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"2"}
                          style={{ "--d": "2" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span>{"."}</span>
                      <span className={"roll-col"}>
                        <span
                          className={"roll-strip"}
                          data-d={"4"}
                          style={{ "--d": "4" }}
                        >
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                          <span>{"0"}</span>
                          <span>{"1"}</span>
                          <span>{"2"}</span>
                          <span>{"3"}</span>
                          <span>{"4"}</span>
                          <span>{"5"}</span>
                          <span>{"6"}</span>
                          <span>{"7"}</span>
                          <span>{"8"}</span>
                          <span>{"9"}</span>
                        </span>
                      </span>
                      <span>{"%"}</span>
                    </b>
                    <em>{"−0.3"}</em>
                  </div>
                </div>
                <div className={"fa-chart"} data-replay={"true"}>
                  <div className={"fa-head"}>{"Revenue by day"}</div>
                  <div className={"fa-plot"}>
                    <span className={"fa-avg"} style={{ bottom: "61.0%" }}>
                      <span>
                        {"avg €"}
                        {"5.5"}
                        {"k"}
                      </span>
                    </span>
                    <span className={"fa-col"} style={{ "--h": "46.7%" }}>
                      <i />
                    </span>
                    <span className={"fa-col"} style={{ "--h": "58.9%" }}>
                      <i />
                    </span>
                    <span className={"fa-col"} style={{ "--h": "42.2%" }}>
                      <i />
                    </span>
                    <span className={"fa-col"} style={{ "--h": "71.1%" }}>
                      <i />
                    </span>
                    <span className={"fa-col"} style={{ "--h": "65.6%" }}>
                      <i />
                    </span>
                    <span className={"fa-col"} style={{ "--h": "90.0%" }}>
                      <i className={"on"}>
                        <b className={"fa-hot"} />
                      </i>
                      <span className={"fa-tip"}>
                        <span>
                          {"Sat"}
                          {" €"}
                          {"8.1"}
                          {"k"}
                        </span>
                      </span>
                    </span>
                    <span className={"fa-col"} style={{ "--h": "52.2%" }}>
                      <i />
                    </span>
                  </div>
                </div>
                <div className={"fa-axis"}>
                  <span>{"Mon"}</span>
                  <span>{"Tue"}</span>
                  <span>{"Wed"}</span>
                  <span>{"Thu"}</span>
                  <span>{"Fri"}</span>
                  <span>{"Sat"}</span>
                  <span>{"Sun"}</span>
                </div>
              </div>
            </div>
          </div>
          <div className={"feature-copy"}>
            <span
              className={"feat-label"}
              data-enter={"true"}
              style={{ "--enter-i": "0" }}
            >
              {"Aplikasi bisnis"}
            </span>
            <h3 data-enter={"true"} style={{ "--enter-i": "1" }}>
              {"Kelola pekerjaan lewat satu aplikasi"}
            </h3>
            <p data-enter={"true"} style={{ "--enter-i": "2" }}>
              {
                "Dashboard, pengaturan akses, dan panel admin disusun mengikuti alur kerja tim Anda."
              }
            </p>
            <code
              className={"feat-meta"}
              data-enter={"true"}
              style={{ "--enter-i": "3" }}
            >
              {"dashboard · admin · laporan"}
            </code>
          </div>
        </article>
      </div>
    </section>
  );
}
