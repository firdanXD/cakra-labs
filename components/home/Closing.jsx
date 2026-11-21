export default function Closing() {
  return (
    <section
      className={"scene lf"}
      data-scene={"light-flood"}
      data-options={'{"hold":2.3,"phoneHold":2}'}
      aria-labelledby={"lf-h"}
    >
      <div className={"scene-stage"}>
        <div className={"lf-ground"} aria-hidden={"true"} />
        <div className={"lf-ground lf-ground--core"} aria-hidden={"true"} />
        <div className={"lf-ground lf-ground--night"} aria-hidden={"true"} />
        <div className={"lf-sun"} aria-hidden={"true"}>
          <div className={"lf-halo"} />
          <div className={"lf-core"} />
        </div>
        <div className={"lf-night"} aria-hidden={"true"}>
          <div className={"lf-night__fill"} />
        </div>
        <div className={"lf-grain"} aria-hidden={"true"} />
        <h2 className={"lf-line"} id={"lf-h"}>
          <span className={"lf-lead"}>{"Rancang kebutuhan,"}</span>{" "}
          <span className={"lf-key"}>{"mulai proyek."}</span>
        </h2>
      </div>
    </section>
  );
}
