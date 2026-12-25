"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function Motion() {
  const path = usePathname();

  useEffect(() => {
    let disposed = false;
    let stopReveal;
    let userMoved = false;
    const noteUser = () => (userMoved = true);
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"];
    const stopNoting = () =>
      inputs.forEach((name) => window.removeEventListener(name, noteUser));
    inputs.forEach((name) =>
      window.addEventListener(name, noteUser, { passive: true }),
    );

    // Scene menambah tinggi halaman setelah browser melompat ke #anchor,
    // jadi posisinya perlu dikoreksi selama pengunjung belum menggulir.
    function alignToHash() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id && document.getElementById(id);
      if (!target || userMoved || disposed) return;
      const lenis = window.Stage.lenis;
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(target, { immediate: true, force: true });
      } else target.scrollIntoView({ behavior: "instant" });
    }

    async function start() {
      const [
        { gsap },
        { ScrollTrigger },
        { SplitText },
        { default: Lenis },
        stage,
        drum,
        comparison,
        { default: reveal },
      ] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/SplitText"),
        import("lenis"),
        import("@/motion/stage"),
        import("@/motion/drum"),
        import("@/motion/comparison"),
        import("@/motion/reveal"),
      ]);
      if (disposed) return;
      Object.assign(window, { gsap, ScrollTrigger, SplitText, Lenis });
      stage.default();
      drum.default();
      comparison.default();
      window.Stage.smooth();
      window.Stage.init();
      ScrollTrigger.refresh();
      alignToHash();
      // SplitText mengukur baris, jadi tunggu font selesai dimuat.
      await document.fonts?.ready;
      if (disposed) return;
      stopReveal = reveal({ gsap, ScrollTrigger, SplitText });
      ScrollTrigger.refresh();
      alignToHash();
      window.Stage.ready().then(() => {
        alignToHash();
        stopNoting();
      });
    }
    start();
    return () => {
      disposed = true;
      stopNoting();
      stopReveal?.();
      window.Stage?.dispose();
    };
  }, [path]);
  return null;
}
