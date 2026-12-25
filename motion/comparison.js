export default function register() {
  (() => {
    let a = window.Stage,
      t = window.gsap,
      e = (window.Scenes = window.Scenes || {});
    if (!a) return;
    let o = [0, 0.05, 0.21, 0.43, 0.69],
      n = [0, 0.18, 0.4, 0.665, 0.93],
      r = o.length,
      l = (a, t = 0, e = 1) => Math.min(e, Math.max(t, a)),
      c = (a, t, e) => {
        let o = l((e - a) / (t - a));
        return o * o * (3 - 2 * o);
      },
      u = (a, t, e) => {
        let o = a.__ba || (a.__ba = {});
        o[t] !== e && ((o[t] = e), a.style.setProperty(t, e));
      };
    function i(a, { root: e, q: n, phone: s }) {
      let p,
        f,
        d,
        h,
        m,
        b,
        g,
        A,
        x,
        y,
        w,
        P,
        S = e.querySelector(".nf-calm"),
        k = e.querySelector(".nf-slop"),
        q = e.querySelector(".nf-ring"),
        v = e.querySelector(".ba-steps"),
        F = n(".ba-step"),
        O = F.map((a) => a.querySelector(".ba-desc")),
        M = n(".ba-chip b"),
        T = F.map(() => 0),
        E = F.map(() => 0),
        R = -1,
        X = () => {
          let t = a.progress(),
            e = 0;
          S.toggleAttribute("data-final", t >= 0.54);
          for (let a = 1; a < r; a++) e += c(o[a] - 0.022, o[a] + 0.022, t);
          let n = 0;
          (F.forEach((a, c) => {
            let i = l(1 - Math.abs(e - c)),
              s = c + 1 < r ? o[c + 1] : 1,
              p = l((t - o[c]) / (s - o[c])),
              f = T[c],
              d = E[c];
            (u(a, "--ba-y", n.toFixed(2) + "px"),
              u(a, "--ba-open", i.toFixed(3)),
              u(a, "--ba-cut", (f * (1 - i)).toFixed(2) + "px"),
              u(
                a,
                "--ba-rails",
                (d + f > 0 ? (d + f * i) / (d + f) : 1).toFixed(4),
              ),
              u(a, "--ba-fill", p.toFixed(4)),
              u(a, "--ba-vis", l(1 - 2 * Math.abs(e - c)).toFixed(3)),
              u(a, "--ba-vy", l((c - e) * 14, -14, 14).toFixed(2) + "px"),
              (n += f * i));
          }),
            M.forEach((a, t) => {
              (u(a, "--ba-roll", l(t - e, -1, 1).toFixed(3)),
                u(a, "--ba-ro", l(1 - Math.abs(t - e)).toFixed(3)));
            }));
          let i = Math.round(e),
            s = F[i].querySelector("button");
          (i !== R || (s && !s.hasAttribute("aria-current"))) &&
            ((R = i),
            F.forEach((a, t) => {
              a.toggleAttribute("data-on", t === i);
              let e = a.querySelector("button");
              e && t === i
                ? e.setAttribute("aria-current", "step")
                : e && e.removeAttribute("aria-current");
            }));
        },
        $ = () => {
          ((T = O.map((a) => a.offsetHeight)),
            (E = F.map((a) => a.querySelector(".ba-title").offsetHeight)),
            u(v, "--ba-reserve", Math.max(...T) + "px"),
            F.forEach((a, t) => {
              u(a, "--ba-railh", E[t] + T[t] + "px");
            }),
            X());
        };
      t.fromTo(
        e.querySelector(".ba-frame"),
        {
          y: s ? 56 : 140,
          rotateX: s ? 16 : 30,
          scale: s ? 0.94 : 0.9,
          transformPerspective: s ? 900 : 1300,
          transformOrigin: "50% 100%",
        },
        {
          y: 0,
          rotateX: 0,
          scale: 1,
          ease: "power1.out",
          scrollTrigger: {
            trigger: e,
            start: "top bottom",
            end: "top top",
            scrub: !0,
            onRefresh: $,
          },
        },
      );
      let _ = (e, o, n, r) => {
          (t.set(e, o), a.fromTo(e, o, { ...n, immediateRender: !1 }, r));
        },
        C = s ? "at 260px 140px" : "at 440px 166px";
      (_([S, q], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, 0.049),
        _(
          q,
          { clipPath: `circle(12px ${C})` },
          { clipPath: `circle(612px ${C})`, duration: 0.12, ease: "power1.in" },
          0.05,
        ),
        _(
          S,
          { clipPath: `circle(0px ${C})` },
          { clipPath: `circle(600px ${C})`, duration: 0.12, ease: "power1.in" },
          0.05,
        ),
        a
          .set([k, q], { autoAlpha: 0 }, 0.172)
          .set(S, { clipPath: "none" }, 0.172),
        (p = n(".nf-calm .nf-logo.o")),
        a.to(p, { autoAlpha: 0, x: -10, duration: 0.03 }, 0.21),
        (f = n(".nf-calm .nf-logo.o .em")),
        a.to(
          f,
          { rotate: -120, scale: 0, duration: 0.03, ease: "back.in(2)" },
          0.21,
        ),
        _(
          n(".nf-calm .nf-logo.n"),
          { autoAlpha: 0, x: 10 },
          { autoAlpha: 1, x: 0, duration: 0.03, ease: "power2.out" },
          0.236,
        ),
        _(
          n(".nf-calm .nf-mark"),
          { scale: 0, rotate: -90 },
          { scale: 1, rotate: 0, duration: 0.03, ease: "back.out(2)" },
          0.24,
        ),
        (d = n(".nf-calm .nf-links.o")),
        a.to(d, { autoAlpha: 0, duration: 0.022 }, 0.214),
        _(
          n(".nf-calm .nf-links.n"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.025 },
          0.238,
        ),
        (h = n(".nf-calm .nf-navbtn.o")),
        a.to(h, { autoAlpha: 0, scale: 0.9, duration: 0.024 }, 0.214),
        _(
          n(".nf-calm .nf-navbtn.n"),
          { autoAlpha: 0, scale: 0.9 },
          { autoAlpha: 1, scale: 1, duration: 0.03, ease: "back.out(1.6)" },
          0.24,
        ),
        (m = n(".nf-calm .nf-h.o .w > span")),
        a.to(
          m,
          {
            yPercent: 135,
            rotate: (a) => (a % 2 ? 7 : -7),
            autoAlpha: 0,
            duration: 0.036,
            stagger: 0.005,
            ease: "power2.in",
          },
          0.214,
        ),
        (b = n(".nf-calm .nf-p.o .w > span")),
        a.to(
          b,
          {
            yPercent: 135,
            autoAlpha: 0,
            duration: 0.03,
            stagger: 0.0024,
            ease: "power2.in",
          },
          0.228,
        ),
        (g = n(".nf-calm .nf-ctas.o > span")),
        a.to(
          g,
          {
            autoAlpha: 0,
            y: 14,
            scale: 0.94,
            duration: 0.03,
            stagger: 0.006,
            ease: "power2.in",
          },
          0.244,
        ),
        (A = n(".nf-calm .nf-card > b")),
        a.to(
          A,
          {
            scale: 0,
            rotate: (a) => [-40, 30, -30][a],
            duration: 0.03,
            stagger: 0.008,
            ease: "back.in(2)",
          },
          0.232,
        ),
        (x = n(".nf-calm .nf-card-t")),
        a.to(x, { y: -40, duration: 0.05, ease: "power3.inOut" }, 0.254),
        (y = n(".nf-calm .nf-ct-o")),
        a.to(y, { autoAlpha: 0, duration: 0.02 }, 0.258),
        _(
          n(".nf-calm .nf-ct-n"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.026 },
          0.28,
        ),
        _(
          n(".nf-calm .nf-h2 .w > span"),
          { yPercent: 120, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.05,
            stagger: 0.006,
            ease: "power3.out",
          },
          0.28,
        ),
        _(
          n(".nf-calm .nf-p2 .w > span"),
          { yPercent: 120, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.045,
            stagger: 0.0024,
            ease: "power3.out",
          },
          0.3,
        ),
        _(
          n(".nf-calm .nf-ctas2 > span"),
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.035,
            stagger: 0.01,
            ease: "power3.out",
          },
          0.33,
        ),
        (w = n(".nf-calm .nf-card")),
        a.to(
          w,
          {
            y: 360,
            x: (a) => [-24, 4, -56][a],
            rotate: (a) => [-12, 7, -10][a],
            duration: 0.075,
            stagger: 0.012,
            ease: "power2.in",
          },
          0.43,
        ),
        (P = n(".nf-calm .nf-card")),
        a.to(P, { autoAlpha: 0, duration: 0.012, stagger: 0.012 }, 0.493),
        _(
          n(".nf-calm .nf-col"),
          { x: 0, y: s ? 26 : 34 },
          { x: 0, y: 0, duration: 0.11, ease: "power3.inOut" },
          0.49,
        ),
        _(
          n(".nf-calm .nf-links.n"),
          { x: 0 },
          { x: 0, duration: 0.11, ease: "power3.inOut" },
          0.49,
        ),
        _(
          n(".nf-calm .nf-signin"),
          { autoAlpha: 0, x: 12 },
          { autoAlpha: 1, x: 0, duration: 0.04, ease: "power2.out" },
          0.56,
        ),
        _(
          n(".nf-calm .nf-doc"),
          {
            autoAlpha: 0,
            y: 250,
            rotateX: 38,
            scale: 0.9,
            transformPerspective: 1100,
            transformOrigin: "50% 0%",
          },
          {
            autoAlpha: 1,
            y: 0,
            rotateX: 0,
            scale: 1,
            duration: 0.13,
            ease: "power3.out",
          },
          0.53,
        ),
        _(
          n(".nf-calm .nf-stats > div"),
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.04,
            stagger: 0.014,
            ease: "power3.out",
          },
          0.66,
        ),
        _(
          n(".nf-calm .nf-line"),
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.09, ease: "power2.inOut" },
          0.69,
        ),
        _(
          n(".nf-calm .nf-area"),
          { opacity: 0 },
          { opacity: 1, duration: 0.05 },
          0.75,
        ),
        _(
          n(".nf-calm .nf-dot"),
          { scale: 0, transformOrigin: "50% 50%" },
          { scale: 1, duration: 0.03, ease: "back.out(2.2)" },
          0.77,
        ),
        _(
          n(".nf-calm .nf-row"),
          { autoAlpha: 0, x: 18 },
          {
            autoAlpha: 1,
            x: 0,
            duration: 0.04,
            stagger: 0.016,
            ease: "power3.out",
          },
          0.77,
        ),
        _(
          n(".nf-calm .nf-pill"),
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.04, ease: "power3.out" },
          0.78,
        ),
        _(
          n(".nf-calm .nf-tint"),
          { autoAlpha: 0, scaleX: 0.35, scaleY: 0.6 },
          {
            autoAlpha: 1,
            scaleX: 1,
            scaleY: 1,
            duration: 0.14,
            ease: "power2.out",
          },
          0.78,
        ),
        _(
          n(".nf-calm .nf-doc-depth"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.08 },
          0.82,
        ),
        _(
          n(".nf-calm .nf-finish"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.1, ease: "sine.inOut" },
          0.78,
        ),
        a.eventCallback("onUpdate", X),
        $());
      return () => S.removeAttribute("data-final");
    }
    e["before-after"] = (t, e = {}) => (
      (t.dataset.marks = n.join(",")),
      a.scene(t, {
        hold: e.hold ?? 3,
        scrub: e.scrub ?? (!!a.lenis || 0.4),
        phone: { hold: e.phoneHold ?? 2 },
        build: i,
      })
    );
  })();
}
