import { projectQuestions } from "@/components/project-questions";

export default function Questions() {
  return (
    <section
      id={"questions"}
      className={"section"}
      aria-labelledby={"questions-title"}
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
                d={
                  "M3 4.6A2.6 2.6 0 0 1 5.6 2h8.8A2.6 2.6 0 0 1 17 4.6v6.8a2.6 2.6 0 0 1-2.6 2.6H9.2l-3.7 3.2c-.4.3-1 0-1-.5V14h0A2.6 2.6 0 0 1 3 11.4V4.6Z"
                }
                fill={"currentColor"}
              />
              <path
                d={"M8.3 6.6a1.8 1.8 0 1 1 2.3 1.7c-.4.1-.6.5-.6.9v.3"}
                stroke={"var(--cream)"}
                strokeWidth={"1.4"}
                strokeLinecap={"round"}
              />
              <circle cx={"10"} cy={"11.2"} r={".85"} fill={"var(--cream)"} />
            </svg>
            {"FAQ"}
          </span>
          <h2
            id={"questions-title"}
            data-enter={"true"}
            style={{ "--enter-i": "1" }}
          >
            {"Pertanyaan yang sering diajukan."}
          </h2>
        </div>
        <div
          className={"cells faq"}
          data-enter={"true"}
          style={{ "--enter-i": "2" }}
        >
          {projectQuestions.map(({ id, title, text }, index) => (
            <div key={id}>
              <div
                data-enter="true"
                style={{ "--enter-i": 3 + Math.floor(index / 2) }}
              >
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
