"use client";

export default function PrintDocumentButton({ label = "Cetak" }) {
  return (
    <button
      type="button"
      className="doc-btn doc-btn--secondary"
      onClick={() => window.print()}
    >
      {label}
    </button>
  );
}
