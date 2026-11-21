"use client";
import { useState } from "react";
export default function CopyButton({ label, command, variant = "install" }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("Disalin");
    } catch {
      setStatus("Salin manual");
    }
    setTimeout(() => setStatus(""), 2000);
  }
  return (
    <button
      type="button"
      className={variant}
      data-copied={status === "Disalin"}
      aria-label={label}
      onClick={copy}
    >
      {variant.includes("install") && (
        <code>
          <span className="p" aria-hidden="true">› </span>
          {command}
        </code>
      )}
      <span className="install-copy" aria-live="polite">
        {status || "⧉"}
      </span>
    </button>
  );
}
