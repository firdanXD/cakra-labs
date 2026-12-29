"use client";

import { useState } from "react";
import { Building2, Layers } from "lucide-react";

export default function SettingsTabs({
  businessContent,
  categoriesContent,
  categoryCount = 0,
}) {
  const [tab, setTab] = useState("business");

  return (
    <div className="admin-tabs-panel">
      <div className="admin-tabs" role="tablist" aria-label="Kategori pengaturan">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "business"}
          className="admin-tab"
          onClick={() => setTab("business")}
        >
          <Building2 size={15} aria-hidden="true" />
          <span>Identitas &amp; Dokumen</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "categories"}
          className="admin-tab"
          onClick={() => setTab("categories")}
        >
          <Layers size={15} aria-hidden="true" />
          <span>Kategori Layanan ({categoryCount})</span>
        </button>
      </div>

      {tab === "business" ? businessContent : categoriesContent}
    </div>
  );
}
