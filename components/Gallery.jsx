"use client";
import { useState } from "react";
import Tabs from "./Tabs";
import { projects } from "./showcase";
export default function Gallery() {
  const [{ active, previous }, setSelection] = useState({
    active: 0,
    previous: null,
  });
  const sideProjects = projects.filter((_, index) => index !== active);

  function select(next) {
    setSelection((selection) =>
      selection.active === next
        ? selection
        : { active: next, previous: selection.active },
    );
  }
  return (
    <div className="work">
      <Tabs
        labels={projects.map(({ name }) => name)}
        title="Contoh tampilan website dan aplikasi"
        prefix="work-tab-"
        panel="work-stage"
        active={active}
        select={select}
      />
      <div
        className="work-scene"
        style={{
          "--work-left": `url("/work/${sideProjects[0].image}.webp")`,
          "--work-right": `url("/work/${sideProjects[1].image}.webp")`,
        }}
      >
        <div className="work-frame">
          <div
            className="work-stage"
            id="work-stage"
            role="tabpanel"
            aria-labelledby={"work-tab-" + active}
            data-dir={previous !== null && active < previous ? "back" : "next"}
          >
            {projects.map(({ name, image, demo }, index) => (
              <div
                key={image}
                className="work-shot"
                data-state={
                  index === active ? "on" : index === previous ? "off" : "idle"
                }
                data-turned={
                  previous !== null && (index === active || index === previous)
                    ? ""
                    : undefined
                }
                aria-hidden={index !== active}
              >
                <a
                  href={demo}
                  target="_blank"
                  rel="noopener"
                  tabIndex={index === active ? 0 : -1}
                >
                  <img
                    src={"/work/" + image + ".webp"}
                    alt={"Buka demo " + name + " di tab baru"}
                  />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
