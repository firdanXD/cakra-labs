"use client";

import { createWhatsappUrl } from "./whatsapp";

export default function InstallPanel() {
  function openWhatsapp(event) {
    event.preventDefault();

    const messageField = event.currentTarget.elements.namedItem("message");
    const message = messageField.value.trim();

    if (!message) {
      messageField.setCustomValidity("Tulis pesan sebelum membuka WhatsApp.");
      messageField.reportValidity();
      return;
    }

    window.location.assign(createWhatsappUrl(message));
  }

  return (
    <form className="project-message" onSubmit={openWhatsapp}>
      <label htmlFor="project-message">Pesan proyek</label>
      <textarea
        id="project-message"
        name="message"
        rows={6}
        placeholder="Ceritakan proyek yang ingin Anda buat."
        required
        onInput={(event) => event.currentTarget.setCustomValidity("")}
      />
      <button className="btn btn-dark" type="submit">
        Buka WhatsApp
      </button>
    </form>
  );
}
