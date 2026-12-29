"use client";

import { useEffect, useState } from "react";
import { UserPlus, X } from "lucide-react";
import { ClientForm } from "@/components/admin/ClientForm";

export default function AddClientModalButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="admin-btn admin-btn--primary"
        onClick={() => setOpen(true)}
      >
        <UserPlus size={15} aria-hidden="true" />
        <span>Tambah Pelanggan</span>
      </button>

      {open && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="admin-modal"
            style={{ width: "min(540px, 100%)" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-client-modal-title"
          >
            <div className="admin-modal-head">
              <h2 id="add-client-modal-title">Tambah Pelanggan Baru</h2>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Tutup dialog"
              >
                <X size={18} />
              </button>
            </div>
            <ClientForm mode="create" />
          </div>
        </div>
      )}
    </>
  );
}
