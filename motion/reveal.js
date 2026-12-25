// Animasi umum situs: elemen masuk, judul per baris, angka harga, hero, footer.
// Konten selalu terlihat tanpa JavaScript; hanya elemen di bawah layar yang
// disembunyikan lebih dulu, jadi tidak ada kedipan pada layar pertama.
export default function reveal({ gsap, ScrollTrigger, SplitText }) {
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: no-preference)", () => {
    const all = (selector) => gsap.utils.toArray(selector);
    const below = (el) => el.getBoundingClientRect().top > innerHeight * 0.92;
    const order = (el) =>
      parseFloat(el.style.getPropertyValue("--enter-i")) || 0;

    // Judul bagian: tiap baris naik dari balik mask.
    const headings = all(".section-head h2").filter(below);
    headings.forEach((heading) => {
      const split = SplitText.create(heading, {
        type: "lines",
        mask: "lines",
        linesClass: "reveal-line",
        aria: "none",
      });
      gsap.from(split.lines, {
        yPercent: 115,
        duration: 1,
        ease: "expo.out",
        stagger: 0.09,
        scrollTrigger: { trigger: heading, start: "top 88%", once: true },
        // Kembalikan teks asli supaya baris bebas mengalir saat resize.
        onComplete: () => split.revert(),
      });
    });

    // Elemen lain yang ditandai data-enter, plus isi halaman detail.
    const items = all(
      "[data-enter], .doc, .process-step, .process-next, .site-end-grid > *",
    ).filter((el) => !headings.includes(el) && below(el));
    const scaled = (el) =>
      el.dataset.enter === "scale" || el.classList.contains("plan");
    items.forEach((el) =>
      gsap.set(el, {
        autoAlpha: 0,
        y: scaled(el) ? 48 : 26,
        scale: scaled(el) ? 0.96 : 1,
      }),
    );
    ScrollTrigger.batch(items, {
      start: "top 90%",
      once: true,
      onEnter: (batch) => {
        batch.sort((a, b) => order(a) - order(b));
        gsap.to(batch, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.95,
          ease: "expo.out",
          stagger: 0.08,
          overwrite: true,
          clearProps: "transform,opacity,visibility",
        });
      },
    });

    const restore = [];

    // Kartu harga: angka menghitung naik, lalu centang tergambar.
    all(".plan").forEach((plan) => {
      if (!below(plan)) return;
      const label = plan.querySelector(".plan-amount")?.lastChild;
      const text = label?.data;
      const match = text?.match(/^([\d.,]+)(.*)$/);
      const timeline = gsap.timeline({
        delay: 0.25,
        scrollTrigger: { trigger: plan, start: "top 78%", once: true },
      });
      if (match) {
        const value = parseFloat(match[1].replace(",", "."));
        const digits = (match[1].split(",")[1] || "").length;
        const count = { v: 0 };
        restore.push(() => (label.data = text));
        const write = () => {
          label.data = count.v.toFixed(digits).replace(".", ",") + match[2];
        };
        timeline.to(count, {
          v: value,
          duration: 1.2,
          ease: "power3.out",
          onUpdate: write,
          onComplete: () => (label.data = text),
        });
      }
      timeline.from(
        plan.querySelectorAll(".plan-features path"),
        {
          strokeDasharray: 16,
          strokeDashoffset: 16,
          duration: 0.45,
          ease: "power2.out",
          stagger: 0.07,
          clearProps: "strokeDasharray,strokeDashoffset",
        },
        0.15,
      );
    });

    // Gambar contoh desain terbuka dari bawah.
    all(".doc > img")
      .filter(below)
      .forEach((image) =>
        gsap.from(image, {
          clipPath: "inset(12% 6% 12% 6% round 28px)",
          scale: 0.96,
          ease: "none",
          scrollTrigger: {
            trigger: image,
            start: "top bottom",
            end: "top 45%",
            scrub: 0.6,
          },
        }),
      );

    // Nomor tahap menyala saat dilewati.
    all(".process-step").forEach((step) =>
      ScrollTrigger.create({
        trigger: step,
        start: "top 62%",
        toggleClass: "is-reached",
        end: "max",
      }),
    );

    // Wordmark footer muncul huruf demi huruf.
    const wordmark = document.querySelector(".site-end-wordmark");
    if (wordmark && below(wordmark)) {
      const split = SplitText.create(wordmark, { type: "chars", aria: "none" });
      gsap.from(split.chars, {
        yPercent: 110,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.045,
        scrollTrigger: { trigger: wordmark, start: "top 97%", once: true },
        onComplete: () => split.revert(),
      });
    }

    // Hero: langit, teks, dan kartu bergerak dengan kecepatan berbeda.
    const hero = document.querySelector(".hero");
    if (hero) {
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        })
        .to(".hero-sky", { y: 90, duration: 1 }, 0)
        .to(".hero-copy", { y: 70, duration: 1 }, 0)
        .to(".hero-copy", { opacity: 0, duration: 0.35 }, 0.25);
    }

    return () => restore.forEach((undo) => undo());
  });

  // Kartu contoh di hero mengikuti pointer (khusus mouse).
  media.add(
    "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) and (min-width: 901px)",
    () => {
      const hero = document.querySelector(".hero");
      const scene = hero?.querySelector(".work-scene");
      if (!scene) return;
      gsap.set(scene, { transformPerspective: 1400 });
      const settings = { duration: 0.9, ease: "power3.out" };
      const turnX = gsap.quickTo(scene, "rotationX", settings);
      const turnY = gsap.quickTo(scene, "rotationY", settings);
      const move = (event) => {
        turnY((event.clientX / innerWidth - 0.5) * 7);
        turnX((event.clientY / innerHeight - 0.5) * -5);
      };
      const rest = () => {
        turnX(0);
        turnY(0);
      };
      hero.addEventListener("pointermove", move);
      hero.addEventListener("pointerleave", rest);
      return () => {
        hero.removeEventListener("pointermove", move);
        hero.removeEventListener("pointerleave", rest);
      };
    },
  );

  // Daftar isi menandai bagian yang sedang dibaca. Tetap aktif pada reduced motion.
  media.add("all", () => {
    const links = gsap.utils.toArray(".toc a, .process-index a");
    const mark = (current) =>
      links.forEach((link) =>
        link === current
          ? link.setAttribute("aria-current", "true")
          : link.removeAttribute("aria-current"),
      );
    links.forEach((link, index) => {
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      ScrollTrigger.create({
        trigger: target,
        start: "top 40%",
        end: "max",
        onEnter: () => mark(link),
        onLeaveBack: () => mark(links[index - 1]),
      });
    });
    return () => mark(null);
  });

  return () => media.revert();
}
