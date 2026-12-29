"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { whatsappUrl } from "@/components/whatsapp";

const links = [
  ["Home", "/"],
  ["Layanan", "/#directions"],
  ["Harga", "/#harga"],
  ["Proses", "/guide"],
  ["Contoh", "/changelog"],
  ["Penawaran", "/request-quote"],
  ["FAQ", "/blog"],
];

export default function Navigation() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [overHero, setOverHero] = useState(path === "/");
  const nav = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    const hero = path === "/" ? document.querySelector(".hero") : null;
    if (!hero) return;
    const sync = () =>
      setOverHero(
        hero.getBoundingClientRect().bottom >=
          (nav.current?.getBoundingClientRect().bottom ?? 0),
      );
    const resize = new ResizeObserver(sync);
    resize.observe(hero);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [path]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!nav.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 701px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  const pageLinks = links.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      aria-current={path === href ? "page" : undefined}
      onClick={() => setOpen(false)}
    >
      {label}
    </Link>
  ));

  return (
    <nav
      ref={nav}
      className="site-nav"
      aria-label="Navigasi utama"
      data-over-hero={path === "/" && overHero && !open}
    >
      <Link
        href="/"
        className="site-nav-brand"
        aria-current={path === "/" ? "page" : undefined}
        onClick={() => setOpen(false)}
      >
        <img src="/mark.png" width="24" height="24" alt="" />
        <span>Cakra Labs</span>
      </Link>
      <div className="site-nav-links">{pageLinks}</div>
      <a
        href={whatsappUrl}
        className="site-nav-cta"
        onClick={() => setOpen(false)}
      >
        <span className="site-nav-cta-desktop">
          Mulai Proyek <span aria-hidden="true">↗</span>
        </span>
        <span className="site-nav-cta-mobile">Hubungi</span>
      </a>
      <button
        ref={toggle}
        type="button"
        className="site-nav-toggle"
        aria-expanded={open}
        aria-controls="site-nav-menu"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true" />
      </button>
      <div className="site-nav-menu" id="site-nav-menu" hidden={!open}>
        {pageLinks}
        <a
          href={whatsappUrl}
          className="site-nav-cta"
          onClick={() => setOpen(false)}
        >
          Mulai Proyek <span aria-hidden="true">↗</span>
        </a>
      </div>
    </nav>
  );
}
