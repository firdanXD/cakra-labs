export default function DesktopApp() {
  return (
    <section className={"section"} aria-labelledby={"tastecode-title"}>
      <div className={"wrap-wide"}>
        <div className={"tc"}>
          <div className={"tc-top"}>
            <div>
              <p
                className={"tc-brand"}
                data-enter={"true"}
                style={{ "--enter-i": "0" }}
              >
                <img
                  alt={""}
                  loading={"lazy"}
                  width={"36"}
                  height={"36"}
                  decoding={"async"}
                  style={{ color: "transparent" }}
                  src={"/mark.png"}
                />
                <span>
                  <b>{"Cakra Labs"}</b>
                  {" · Contoh pengerjaan"}
                </span>
              </p>
              <h2
                id={"tastecode-title"}
                data-enter={"true"}
                style={{ "--enter-i": "1" }}
              >
                {"Dari brief ke website siap ditinjau."}
              </h2>
              <p data-enter={"true"} style={{ "--enter-i": "2" }}>
                {
                  "Ikuti contoh pengerjaan website kedai kopi, mulai dari kebutuhan, rancangan, sampai peninjauan di desktop dan ponsel."
                }
              </p>
            </div>
            <div
              className={"tc-actions"}
              data-enter={"true"}
              style={{ "--enter-i": "3" }}
            >
              <a
                href={"/guide"}
                className={"btn btn-light"}
              >
                {"Lihat proses"}
                <svg
                  width={"16"}
                  height={"16"}
                  viewBox={"0 0 24 24"}
                  fill={"none"}
                  stroke={"currentColor"}
                  strokeWidth={"1.75"}
                  strokeLinecap={"round"}
                  strokeLinejoin={"round"}
                  aria-hidden={"true"}
                >
                  <path d={"M7 17 17 7"} />
                  <path d={"M8 7h9v9"} />
                </svg>
              </a>
              <a
                href={"/changelog"}
                className={"btn btn-ghost"}
              >
                <svg
                  width={"16"}
                  height={"16"}
                  viewBox={"0 0 24 24"}
                  fill={"currentColor"}
                  aria-hidden={"true"}
                >
                  <path
                    d={
                      "M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-.99-.02-1.94-3.2.69-3.88-1.54-3.88-1.54-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.34.96.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.27-5.24-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.17a10.93 10.93 0 0 1 5.74 0c2.19-1.48 3.15-1.17 3.15-1.17.62 1.59.23 2.76.11 3.05.74.8 1.18 1.82 1.18 3.07 0 4.4-2.69 5.36-5.25 5.65.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z"
                    }
                  />
                </svg>
                {"Lihat contoh"}
              </a>
            </div>
          </div>
          <div className={"tcw-stage"}>
            <p className={"sr-only"}>
              {
                "Contoh alur pengerjaan website kedai kopi yang menunjukkan persiapan brief, rancangan, pengembangan, dan peninjauan."
              }
            </p>
            <div className={"tcw-glow"} aria-hidden={"true"} />
            <div className={"tcw-flare"} aria-hidden={"true"} />
            <div className={"tcw-lift"}>
              <div className={"tcw"} aria-hidden={"true"}>
                <aside className={"tcw-rail"}>
                  <div className={"tcw-lights"}>
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className={"tcw-nav"}>
                    <div className={"tcw-nav-row"}>
                      <span className={"tcw-item"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <path
                            d={
                              "M7 7h-1a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-1"
                            }
                          />
                          <path
                            d={
                              "M20.385 6.585a2.1 2.1 0 0 0-2.97-2.97l-8.415 8.385v3h3l8.385-8.415z"
                            }
                          />
                          <path d={"M16 5l3 3"} />
                        </svg>
                        {"New chat"}
                      </span>
                      <span className={"tcw-ibtn"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <circle cx={"10"} cy={"10"} r={"7"} />
                          <path d={"M21 21l-6-6"} />
                        </svg>
                      </span>
                    </div>
                    <span className={"tcw-item"}>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <path
                          d={
                            "M12 19h-7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v3.5"
                          }
                        />
                        <path d={"M16 19h6"} />
                        <path d={"M19 16v6"} />
                      </svg>
                      {"New project"}
                    </span>
                    <span className={"tcw-item"}>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <circle cx={"6"} cy={"18"} r={"2"} />
                        <circle cx={"6"} cy={"6"} r={"2"} />
                        <circle cx={"18"} cy={"18"} r={"2"} />
                        <path d={"M6 8v8"} />
                        <path d={"M11 6h5a2 2 0 0 1 2 2v8"} />
                        <path d={"M14 9l-3-3l3-3"} />
                      </svg>
                      {"Pull requests"}
                    </span>
                  </div>
                  <div className={"tcw-sect"}>
                    <span>{"Projects"}</span>
                    <svg
                      viewBox={"0 0 24 24"}
                      fill={"none"}
                      stroke={"currentColor"}
                      strokeWidth={"1.75"}
                      strokeLinecap={"round"}
                      strokeLinejoin={"round"}
                      aria-hidden={"true"}
                      focusable={"false"}
                    >
                      <path d={"M12 5v14"} />
                      <path d={"M5 12h14"} />
                    </svg>
                  </div>
                  <ul className={"tcw-tree"}>
                    <li>
                      <span className={"tcw-proj"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <path
                            d={
                              "M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2"
                            }
                          />
                        </svg>
                        {"bohne-soehne"}
                      </span>
                      <ul>
                        <li className={"tcw-sess is-on"}>
                          <span>{"Bohne & Söhne website"}</span>
                          <span className={"tcw-sess-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                        </li>
                        <li className={"tcw-sess"}>
                          <span>{"Opening hours copy"}</span>
                        </li>
                      </ul>
                    </li>
                    <li>
                      <span className={"tcw-proj"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <path
                            d={
                              "M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2"
                            }
                          />
                        </svg>
                        {"nachtschicht"}
                      </span>
                    </li>
                    <li>
                      <span className={"tcw-proj"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <path
                            d={
                              "M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2"
                            }
                          />
                        </svg>
                        {"portfolio"}
                      </span>
                    </li>
                  </ul>
                </aside>
                <div className={"tcw-main"}>
                  <div className={"tcw-bar"}>
                    <span className={"tcw-title"}>
                      {"Bohne & Söhne website"}
                    </span>
                    <svg
                      viewBox={"0 0 24 24"}
                      fill={"none"}
                      stroke={"currentColor"}
                      strokeWidth={"1.75"}
                      strokeLinecap={"round"}
                      strokeLinejoin={"round"}
                      aria-hidden={"true"}
                      focusable={"false"}
                      className={"tcw-dots"}
                    >
                      <circle cx={"5"} cy={"12"} r={"1"} />
                      <circle cx={"12"} cy={"12"} r={"1"} />
                      <circle cx={"19"} cy={"12"} r={"1"} />
                    </svg>
                    <span className={"tcw-bar-end"}>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <rect
                          x={"4"}
                          y={"4"}
                          width={"16"}
                          height={"16"}
                          rx={"2"}
                        />
                        <path d={"M4 15h16"} />
                      </svg>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <rect
                          x={"4"}
                          y={"4"}
                          width={"16"}
                          height={"16"}
                          rx={"2"}
                        />
                        <path d={"M15 4v16"} />
                      </svg>
                    </span>
                  </div>
                  <div className={"tcw-chat"}>
                    <div className={"tcw-brief"}>
                      {
                        "Build a one-page website for Bohne & Söhne, a coffee shop and roastery in Leipzig: the storefront, roast day and the questions people ask at the counter."
                      }
                    </div>
                    <ol className={"tcw-log"}>
                      <li className={"tcw-say"} data-say={"start"}>
                        {"Brief locked in. Starting the design."}
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"0"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Creating brand direction"}
                        </span>
                        <span className={"tcw-meta tcw-sw"}>
                          <i style={{ background: "#1c1c1c" }} />
                          <i style={{ background: "#d6f39b" }} />
                          <i style={{ background: "#f6f6f4" }} />
                          <i style={{ background: "#c9c9c6" }} />
                        </span>
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"1"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Planning the page"}
                        </span>
                        <span className={"tcw-meta"}>{"4 sections"}</span>
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"2"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Gathering assets"}
                        </span>
                        <span className={"tcw-meta tcw-thumbs"}>
                          <span>
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"180"}
                              height={"128"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/thumb-green.webp"}
                            />
                          </span>
                          <span>
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"180"}
                              height={"128"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/thumb-roast.webp"}
                            />
                          </span>
                          <span>
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"180"}
                              height={"128"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/thumb-dropped.webp"}
                            />
                          </span>
                        </span>
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"3"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Building the website"}
                        </span>
                        <span className={"tcw-meta"}>
                          {"index.html, styles.css"}
                        </span>
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"4"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Starting the preview"}
                        </span>
                        <span className={"tcw-meta"}>{"127.0.0.1:4173"}</span>
                      </li>
                      <li
                        className={"tcw-step"}
                        data-step={"5"}
                        data-s={"done"}
                      >
                        <span className={"tcw-ico"}>
                          <span className={"tcw-spin"}>
                            <svg
                              viewBox={"0 0 24 24"}
                              fill={"none"}
                              aria-hidden={"true"}
                              focusable={"false"}
                            >
                              <circle
                                cx={"12"}
                                cy={"12"}
                                r={"8.5"}
                                stroke={"currentColor"}
                                strokeOpacity={"0.22"}
                                strokeWidth={"2.4"}
                              />
                              <path
                                d={"M12 3.5a8.5 8.5 0 0 1 8.5 8.5"}
                                stroke={"currentColor"}
                                strokeWidth={"2.4"}
                                strokeLinecap={"round"}
                              />
                            </svg>
                          </span>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                            className={"tcw-check"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                        </span>
                        <span className={"tcw-label"}>
                          {"Reviewing the design"}
                        </span>
                        <span className={"tcw-meta"}>{"1440 and 390"}</span>
                      </li>
                      <li className={"tcw-say tcw-say-end"} data-say={"end"}>
                        {"The page passed review. It is open in the preview."}
                      </li>
                    </ol>
                  </div>
                </div>
                <div className={"tcw-panel"} data-tab={"browser"}>
                  <div className={"tcw-tabs"}>
                    <span className={"tcw-tab-ind"} />
                    <span className={"tcw-tab tcw-tab-b"}>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <circle cx={"12"} cy={"12"} r={"9"} />
                        <path d={"M3.6 9h16.8"} />
                        <path d={"M3.6 15h16.8"} />
                        <path d={"M11.5 3a17 17 0 0 0 0 18"} />
                        <path d={"M12.5 3a17 17 0 0 1 0 18"} />
                      </svg>
                      {"Browser"}
                    </span>
                    <span className={"tcw-tab tcw-tab-d"}>
                      <svg
                        viewBox={"0 0 24 24"}
                        fill={"none"}
                        stroke={"currentColor"}
                        strokeWidth={"1.75"}
                        strokeLinecap={"round"}
                        strokeLinejoin={"round"}
                        aria-hidden={"true"}
                        focusable={"false"}
                      >
                        <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                        <path
                          d={
                            "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                          }
                        />
                        <path d={"M12 10v4"} />
                        <path d={"M10 12h4"} />
                        <path d={"M10 17h4"} />
                      </svg>
                      {"Diff"}
                    </span>
                  </div>
                  <div className={"tcw-panes"}>
                    <div className={"tcw-pane tcw-pane-diff"}>
                      <div className={"tcw-diff-head"}>{"Changes"}</div>
                      <div className={"tcw-diff-empty"}>{"No changes yet"}</div>
                      <ul className={"tcw-files"}>
                        <li data-file={"0"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"project/brief.json"}</span>
                          <b>
                            {"+"}
                            {"24"}
                          </b>
                        </li>
                        <li data-file={"1"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"project/brand.json"}</span>
                          <b>
                            {"+"}
                            {"31"}
                          </b>
                        </li>
                        <li data-file={"2"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"project/page.json"}</span>
                          <b>
                            {"+"}
                            {"58"}
                          </b>
                        </li>
                        <li data-file={"3"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"project/assets.json"}</span>
                          <b>
                            {"+"}
                            {"19"}
                          </b>
                        </li>
                        <li data-file={"4"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"index.html"}</span>
                          <b>
                            {"+"}
                            {"186"}
                          </b>
                        </li>
                        <li data-file={"5"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M14 3v4a1 1 0 0 0 1 1h4"} />
                            <path
                              d={
                                "M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"
                              }
                            />
                          </svg>
                          <span>{"styles.css"}</span>
                          <b>
                            {"+"}
                            {"243"}
                          </b>
                        </li>
                      </ul>
                      <div className={"tcw-code"}>
                        <span>
                          <b>{"+"}</b>
                          <em className={"t"}>{"<header"}</em>
                          <em className={"a"}>{" class"}</em>
                          {"="}
                          <em className={"s"}>{'"shop"'}</em>
                          <em className={"t"}>{">"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          {"  "}
                          <em className={"t"}>{"<a"}</em>
                          <em className={"a"}>{" class"}</em>
                          {"="}
                          <em className={"s"}>{'"mark"'}</em>
                          <em className={"t"}>{">"}</em>
                          {"Bohne &amp; Söhne"}
                          <em className={"t"}>{"</a>"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          {"  "}
                          <em className={"t"}>{"<h1>"}</em>
                          {"Twenty seats and a roaster"}
                          <em className={"t"}>{"</h1>"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          {"  "}
                          <em className={"t"}>{"<p>"}</em>
                          {"Open tomorrow from 8:00."}
                          <em className={"t"}>{"</p>"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          {"  "}
                          <em className={"t"}>{"<a"}</em>
                          <em className={"a"}>{" href"}</em>
                          {"="}
                          <em className={"s"}>{'"#map"'}</em>
                          <em className={"t"}>{">"}</em>
                          {"Get directions"}
                          <em className={"t"}>{"</a>"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          <em className={"t"}>{"</header>"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          <em className={"t"}>{"<section"}</em>
                          <em className={"a"}>{" id"}</em>
                          {"="}
                          <em className={"s"}>{'"roast"'}</em>
                          <em className={"t"}>{">"}</em>
                        </span>
                        <span>
                          <b>{"+"}</b>
                          {"  "}
                          <em className={"t"}>{"<h2>"}</em>
                          {"Monday is roast day"}
                          <em className={"t"}>{"</h2>"}</em>
                        </span>
                      </div>
                    </div>
                    <div className={"tcw-pane tcw-pane-browser"}>
                      <div className={"tcw-url"}>
                        <svg
                          viewBox={"0 0 24 24"}
                          fill={"none"}
                          stroke={"currentColor"}
                          strokeWidth={"1.75"}
                          strokeLinecap={"round"}
                          strokeLinejoin={"round"}
                          aria-hidden={"true"}
                          focusable={"false"}
                        >
                          <path d={"M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"} />
                          <path d={"M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"} />
                        </svg>
                        <span className={"tcw-field"}>{"127.0.0.1:4173"}</span>
                        <span className={"tcw-chip"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                          {"1440"}
                        </span>
                        <span className={"tcw-chip"}>
                          <svg
                            viewBox={"0 0 24 24"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={"1.75"}
                            strokeLinecap={"round"}
                            strokeLinejoin={"round"}
                            aria-hidden={"true"}
                            focusable={"false"}
                          >
                            <path d={"M5 12l5 5l10-10"} />
                          </svg>
                          {"390"}
                        </span>
                      </div>
                      <div className={"tcw-view"}>
                        <div className={"tcw-page"}>
                          <div className={"tcw-page-col"}>
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"2400"}
                              height={"1388"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/coffee-storefront.webp"}
                            />
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"2400"}
                              height={"1388"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/coffee-roast.webp"}
                            />
                            <img
                              alt={""}
                              loading={"lazy"}
                              width={"2400"}
                              height={"1388"}
                              decoding={"async"}
                              style={{ color: "transparent" }}
                              src={"/work/coffee-questions.webp"}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
