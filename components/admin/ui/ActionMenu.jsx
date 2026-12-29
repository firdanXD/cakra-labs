"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";

export default function ActionMenu({ items = [], label = "Menu aksi" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div className="admin-dropdown" ref={wrapRef}>
      <button
        type="button"
        className="admin-btn admin-btn--secondary admin-btn--icon"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <div className="admin-dropdown-menu" role="menu">
          {items.map((item, idx) => {
            const Icon = item.icon;
            const cls = item.danger
              ? "admin-dropdown-item is-danger"
              : "admin-dropdown-item";
            if (item.href) {
              return item.external ? (
                <a
                  key={idx}
                  href={item.href}
                  role="menuitem"
                  className={cls}
                  onClick={() => setOpen(false)}
                >
                  {Icon && <Icon size={15} aria-hidden="true" />}
                  <span>{item.label}</span>
                </a>
              ) : (
                <Link
                  key={idx}
                  href={item.href}
                  role="menuitem"
                  className={cls}
                  onClick={() => setOpen(false)}
                >
                  {Icon && <Icon size={15} aria-hidden="true" />}
                  <span>{item.label}</span>
                </Link>
              );
            }
            return (
              <button
                key={idx}
                type="button"
                role="menuitem"
                className={cls}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {Icon && <Icon size={15} aria-hidden="true" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
