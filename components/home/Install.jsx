import Link from "next/link";
import InstallPanel from "@/components/InstallPanel";
export default function Install() {
  return (
    <section
      id={"install"}
      className={"section"}
      aria-labelledby={"install-title"}
    >
      <div className={"wrap"}>
        <div className={"section-head"}>
          <span
            className={"eyebrow"}
            data-enter={"true"}
            style={{ "--enter-i": "0" }}
          >
            <svg viewBox={"0 0 20 20"} fill={"none"} aria-hidden={"true"}>
              <rect
                x={"1.5"}
                y={"3"}
                width={"17"}
                height={"14"}
                rx={"3.5"}
                fill={"currentColor"}
              />
              <path
                d={"m5.2 8 2.6 2.2-2.6 2.2"}
                stroke={"var(--cream)"}
                strokeWidth={"1.5"}
                strokeLinecap={"round"}
                strokeLinejoin={"round"}
              />
              <path
                d={"M10 13h4.6"}
                stroke={"var(--cream)"}
                strokeWidth={"1.5"}
                strokeLinecap={"round"}
              />
            </svg>
            {"Mulai proyek"}
          </span>
          <h2
            id={"install-title"}
            data-enter={"true"}
            style={{ "--enter-i": "1" }}
          >
            {"Ceritakan kebutuhan proyek Anda"}
          </h2>
          <p data-enter={"true"} style={{ "--enter-i": "2" }}>
            {
              "Tulis kebutuhan proyek Anda, lalu lanjutkan percakapan di WhatsApp."
            }
          </p>
        </div>
        <div
          className={"surface install-card"}
          data-enter={"scale"}
          style={{ "--enter-i": "3" }}
        >
          <InstallPanel />
        </div>
        <p style={{ marginTop: 18, textAlign: "center", color: "var(--text-2)", fontSize: 14.5 }}>
          Ingin menerima dokumen quotation resmi?{" "}
          <Link className="link" href="/request-quote">
            Isi formulir permintaan penawaran
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
