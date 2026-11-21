import Gallery from "@/components/Gallery";
export default function Hero() {
  return (
    <section className={"hero"} aria-labelledby={"hero-title"}>
      <div className={"hero-top"} data-hero={"true"}>
        <div className={"hero-glow"} aria-hidden={"true"}>
          <div className={"hero-veil"} />
          <div className={"hero-sun"}>
            <div className={"hero-sun-core"} />
          </div>
        </div>
        <div className={"hero-copy"}>
          <h1 id={"hero-title"} className={"hero-title"}>
            <span className={"hero-title-line"}>
              <span>
                <span className={"hero-word"}>
                  <span style={{ "--l": "0", "--w": "0" }}>{"Jasa"}</span>
                </span>
              </span>
              <span>
                {" "}
                <span className={"hero-word"}>
                  <span style={{ "--l": "0", "--w": "1" }}>{"pembuatan"}</span>
                </span>
              </span>
              <span>
                {" "}
                <span className={"hero-word"}>
                  <span style={{ "--l": "0", "--w": "2" }}>{"website"}</span>
                </span>
              </span>
              <span>
                {" "}
                <span className={"hero-word"}>
                  <span style={{ "--l": "0", "--w": "3" }}>{"dan"}</span>
                </span>
              </span>{" "}
            </span>
            <span className={"hero-title-line"}>
              <span>
                <span className={"hero-word"}>
                  <span style={{ "--l": "1", "--w": "4" }}>{"aplikasi"}</span>
                </span>
              </span>
              <span>
                {" "}
                <span className={"hero-word"}>
                  <span style={{ "--l": "1", "--w": "5" }}>{"untuk"}</span>
                </span>
              </span>
              <span>
                {" "}
                <span className={"hero-word"}>
                  <span style={{ "--l": "1", "--w": "6" }}>{"bisnis"}</span>
                </span>
              </span>
            </span>
          </h1>
          <p>
            {
              "Dari website profil dan toko online sampai dashboard dan aplikasi internal, Cakra Labs merancang dan membangun produk digital sesuai kebutuhan bisnis Anda."
            }
          </p>
          <div className={"hero-actions"}>
            <a className="install" href="#install">
              <code>Mulai proyek</code>
              <span className="install-copy" aria-hidden="true">
                →
              </span>
            </a>
            <a className={"btn btn-light"} href={"#directions"}>
              {"Jenis proyek"}
              <svg
                width={"16"}
                height={"16"}
                viewBox={"0 0 24 24"}
                fill={"none"}
                stroke={"currentColor"}
                strokeWidth={"1.75"}
                strokeLinecap={"round"}
                strokeLinejoin={"round"}
                className={"arrow"}
                aria-hidden={"true"}
              >
                <path d={"M5 12h14"} />
                <path d={"m13 6 6 6-6 6"} />
              </svg>
            </a>
          </div>
        </div>
      </div>
      <Gallery />
    </section>
  );
}
