"use client";
import { useEffect, useRef, useState } from "react";
import Tabs from "./Tabs";
import { projects } from "./showcase";

const COUNT = projects.length;

// Jarak kartu ke tengah pada lintasan melingkar: 0 = tengah, -1 kiri, 1 kanan.
function offset(index, position) {
  const distance = (((index - position) % COUNT) + COUNT) % COUNT;
  return distance > COUNT / 2 ? distance - COUNT : distance;
}

// --step dan --shrink diatur di CSS supaya bisa berbeda per ukuran layar.
function place(d) {
  const away = Math.abs(d);
  return {
    transform: `translateX(calc(var(--step) * ${d.toFixed(4)})) translateY(${(away * 7.5).toFixed(3)}%) scale(calc(1 - var(--shrink) * ${away.toFixed(4)})) rotateY(${(d * 24).toFixed(3)}deg) rotateZ(${(d * 3).toFixed(3)}deg)`,
    // Kartu berpindah sisi di titik terjauh, jadi harus sudah tak terlihat.
    opacity: String(Math.min(1, Math.max(0, (COUNT / 2 - away) * 4))),
    zIndex: away < 0.5 ? "2" : "1",
  };
}

export default function Gallery() {
  const [active, setActive] = useState(0);
  const scene = useRef(null);
  const motion = useRef({ position: 0, target: 0, velocity: 0, frame: 0 });
  const drag = useRef(null);
  const dragged = useRef(false);

  useEffect(() => {
    const state = motion.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  function draw() {
    [...scene.current.children].forEach((card, index) =>
      Object.assign(card.style, place(offset(index, motion.current.position))),
    );
  }

  // Pegas tanpa pantulan yang meneruskan kecepatan geseran.
  function glideTo(target) {
    const state = motion.current;
    state.target = target;
    setActive(((target % COUNT) + COUNT) % COUNT);
    cancelAnimationFrame(state.frame);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      state.position = target;
      state.velocity = 0;
      draw();
      return;
    }
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.032);
      last = now;
      const gap = state.position - state.target;
      state.velocity += (-110 * gap - 21 * state.velocity) * dt;
      state.position += state.velocity * dt;
      if (Math.abs(gap) < 0.001 && Math.abs(state.velocity) < 0.01) {
        state.position = state.target;
        state.velocity = 0;
      } else state.frame = requestAnimationFrame(tick);
      draw();
    };
    state.frame = requestAnimationFrame(tick);
  }

  function select(index) {
    const { target } = motion.current;
    glideTo(target + offset(index, target));
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    dragged.current = false;
    const card = scene.current.firstElementChild;
    const step = parseFloat(getComputedStyle(card).getPropertyValue("--step"));
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      lastX: event.clientX,
      time: event.timeStamp,
      width: (card.offsetWidth * step) / 100,
      moving: false,
    };
  }

  function onPointerMove(event) {
    const hold = drag.current;
    if (hold?.id !== event.pointerId) return;
    const state = motion.current;
    if (!hold.moving) {
      if (Math.abs(event.clientX - hold.x) < 6) return;
      hold.moving = dragged.current = true;
      hold.x = hold.lastX = event.clientX;
      hold.time = event.timeStamp;
      hold.from = state.position;
      cancelAnimationFrame(state.frame);
      state.velocity = 0;
      scene.current.setPointerCapture(event.pointerId);
      scene.current.dataset.dragging = "";
      return;
    }
    const dt = Math.max(event.timeStamp - hold.time, 1) / 1000;
    const speed = (hold.lastX - event.clientX) / hold.width / dt;
    state.velocity += (speed - state.velocity) * 0.4;
    state.position = hold.from + (hold.x - event.clientX) / hold.width;
    hold.lastX = event.clientX;
    hold.time = event.timeStamp;
    draw();
  }

  function onPointerEnd(event) {
    const hold = drag.current;
    if (hold?.id !== event.pointerId) return;
    drag.current = null;
    if (!hold.moving) return;
    delete scene.current.dataset.dragging;
    const state = motion.current;
    // Berhenti dulu sebelum dilepas berarti tidak ada lemparan.
    if (event.type !== "pointerup" || event.timeStamp - hold.time > 80)
      state.velocity = 0;
    state.velocity = Math.max(-8, Math.min(8, state.velocity));
    const nearest = Math.round(state.position);
    const thrown = Math.round(state.position + state.velocity * 0.2);
    glideTo(Math.max(nearest - 1, Math.min(nearest + 1, thrown)));
  }

  function onCardClick(event, index) {
    if (dragged.current) event.preventDefault();
    else if (index !== active) {
      event.preventDefault();
      select(index);
    }
  }

  return (
    <div className="work">
      <Tabs
        labels={projects.map(({ name }) => name)}
        title="Contoh tampilan website dan aplikasi"
        prefix="work-tab-"
        panel="work-scene"
        active={active}
        select={select}
      />
      <div
        ref={scene}
        className="work-scene"
        id="work-scene"
        role="tabpanel"
        aria-labelledby={"work-tab-" + active}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        // Cegah seret gambar bawaan browser dan fokus dari mouse.
        onMouseDown={(event) => event.preventDefault()}
      >
        {projects.map(({ name, image, demo }, index) => (
          <div
            key={image}
            className="work-frame"
            style={place(offset(index, 0))}
            aria-hidden={index !== active}
          >
            <a
              className="work-stage"
              href={demo}
              target="_blank"
              rel="noopener"
              draggable={false}
              tabIndex={index === active ? 0 : -1}
              onClick={(event) => onCardClick(event, index)}
            >
              <img
                src={"/work/" + image + ".webp"}
                alt={"Buka demo " + name + " di tab baru"}
                draggable={false}
              />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
