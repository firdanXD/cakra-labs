"use client";
import { useEffect } from "react";
export default function Motion() {
  useEffect(() => {
    let disposed = false;
    async function start() {
      const [
        { gsap },
        { ScrollTrigger },
        { SplitText },
        { default: Lenis },
        stage,
        drum,
        comparison,
      ] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/SplitText"),
        import("lenis"),
        import("@/motion/stage"),
        import("@/motion/drum"),
        import("@/motion/comparison"),
      ]);
      if (disposed) return;
      Object.assign(window, { gsap, ScrollTrigger, SplitText, Lenis });
      stage.default();
      drum.default();
      comparison.default();
      window.Stage.smooth();
      window.Stage.init();
      window.Stage.ready();
    }
    start();
    return () => {
      disposed = true;
      window.Stage?.dispose();
    };
  }, []);
  return null;
}
