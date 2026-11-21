"use client";

import { useState } from "react";
import Tabs from "./Tabs";
import { createWhatsappUrl } from "./whatsapp";

const projectTypes = [
  {
    label: "Website",
    fields: [
      [
        "Tujuan website",
        "Misalnya, memperkenalkan layanan atau menerima pendaftaran.",
      ],
      [
        "Halaman yang dibutuhkan",
        "Misalnya, beranda, daftar layanan, dan kontak.",
      ],
    ],
  },
  {
    label: "Toko online",
    fields: [
      ["Produk yang dijual", "Sebutkan jenis produk dan perkiraan jumlahnya."],
      [
        "Cara menerima pesanan",
        "Misalnya, lewat WhatsApp atau checkout di website.",
      ],
    ],
  },
  {
    label: "Aplikasi",
    fields: [
      [
        "Pekerjaan yang ingin dipermudah",
        "Misalnya, mencatat pesanan atau mengatur jadwal.",
      ],
      [
        "Pengguna dan fitur utama",
        "Misalnya, admin mengelola data dan pelanggan melihat status.",
      ],
    ],
  },
];

export default function InstallPanel() {
  const [active, setActive] = useState(0);
  const { label, fields } = projectTypes[active];
  const message = [
    "Halo Cakra Labs, saya ingin konsultasi tentang proyek " +
      label.toLowerCase() +
      ".",
    "",
    ...fields.map(([name]) => name + ": "),
  ].join("\n");

  return (
    <>
      <Tabs
        labels={projectTypes.map(({ label }) => label)}
        title="Pilih jenis proyek"
        prefix="install-tab-"
        panel="install-panel"
        active={active}
        select={setActive}
      />
      <div
        role="tabpanel"
        id="install-panel"
        aria-labelledby={"install-tab-" + active}
      >
        <dl className="project-intake-fields">
          {fields.map(([name, example]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{example}</dd>
            </div>
          ))}
        </dl>
        <a className="btn btn-dark" href={createWhatsappUrl(message)}>
          Buka WhatsApp
        </a>
      </div>
    </>
  );
}
