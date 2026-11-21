const message =
  "Halo Cakra Labs, saya ingin konsultasi tentang proyek website atau aplikasi.";

export function createWhatsappUrl(text) {
  return "https://wa.me/6285181615314?text=" + encodeURIComponent(text);
}

export const whatsappUrl = createWhatsappUrl(message);
