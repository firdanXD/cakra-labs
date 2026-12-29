"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, UserPlus } from "lucide-react";
import ToastBanner from "@/components/admin/ui/ToastBanner";

const EMPTY_CLIENT = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  address: "",
  taxId: "",
  notes: "",
};

export function ClientForm({ mode = "create", initialData = null }) {
  const router = useRouter();
  const [form, setForm] = useState(
    initialData
      ? {
          name: initialData.name || "",
          companyName: initialData.company_name || "",
          email: initialData.email || "",
          phone: initialData.phone || "",
          address: initialData.address || "",
          taxId: initialData.tax_id || "",
          notes: initialData.notes || "",
        }
      : EMPTY_CLIENT,
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setFieldErrors({});

    try {
      const endpoint =
        mode === "edit"
          ? `/api/admin/clients/${initialData.id}`
          : "/api/admin/clients";
      const response = await fetch(endpoint, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        const errs = {};
        if (Array.isArray(payload?.error?.details)) {
          for (const item of payload.error.details) {
            if (item.field) errs[item.field] = item.message;
          }
        }
        setFieldErrors(errs);
        setMessage({
          tone: "error",
          text: payload?.error?.message || "Gagal menyimpan data pelanggan.",
        });
        return;
      }

      if (mode === "create") {
        setForm(EMPTY_CLIENT);
        setMessage({ tone: "success", text: "Pelanggan berhasil ditambahkan." });
      } else {
        setMessage({ tone: "success", text: "Data pelanggan diperbarui." });
      }
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      {message && (
        <ToastBanner
          tone={message.tone}
          message={message.text}
          onClose={() => setMessage(null)}
        />
      )}

      <div className="admin-field">
        <label htmlFor={`client-name-${mode}`}>
          Nama pelanggan
          <span className="admin-req" aria-hidden="true">*</span>
        </label>
        <input
          id={`client-name-${mode}`}
          type="text"
          className="admin-input"
          placeholder="Nama lengkap PIC"
          required
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
        />
        {fieldErrors.name && (
          <span className="admin-field-error">{fieldErrors.name}</span>
        )}
      </div>

      <div className="admin-field">
        <label htmlFor={`client-company-${mode}`}>Perusahaan / bisnis</label>
        <input
          id={`client-company-${mode}`}
          type="text"
          className="admin-input"
          placeholder="Opsional"
          value={form.companyName}
          onChange={(e) => update("companyName", e.target.value)}
        />
      </div>

      <div className="admin-grid-2">
        <div className="admin-field">
          <label htmlFor={`client-email-${mode}`}>Email</label>
          <input
            id={`client-email-${mode}`}
            type="email"
            className="admin-input"
            placeholder="nama@bisnis.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
          {fieldErrors.email && (
            <span className="admin-field-error">{fieldErrors.email}</span>
          )}
        </div>
        <div className="admin-field">
          <label htmlFor={`client-phone-${mode}`}>Telepon / WhatsApp</label>
          <input
            id={`client-phone-${mode}`}
            type="tel"
            className="admin-input admin-mono"
            placeholder="628..."
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="admin-field">
        <label htmlFor={`client-address-${mode}`}>Alamat</label>
        <textarea
          id={`client-address-${mode}`}
          className="admin-textarea"
          rows={2}
          placeholder="Alamat penagihan resmi"
          value={form.address}
          onChange={(e) => update("address", e.target.value)}
        />
      </div>

      <div className="admin-field">
        <label htmlFor={`client-tax-${mode}`}>NPWP / Tax ID</label>
        <input
          id={`client-tax-${mode}`}
          type="text"
          className="admin-input admin-mono"
          placeholder="Opsional"
          value={form.taxId}
          onChange={(e) => update("taxId", e.target.value)}
        />
      </div>

      <div className="admin-field">
        <label htmlFor={`client-notes-${mode}`}>Catatan internal</label>
        <textarea
          id={`client-notes-${mode}`}
          className="admin-textarea"
          rows={2}
          placeholder="Hanya terlihat oleh admin"
          value={form.notes}
          onChange={(e) => update("notes", e.target.value)}
        />
      </div>

      <div className="admin-actions">
        <button
          type="submit"
          className="admin-btn admin-btn--primary"
          disabled={saving}
          style={{ width: "100%" }}
        >
          {saving ? (
            <Loader2 size={16} className="admin-spin" aria-hidden="true" />
          ) : mode === "edit" ? (
            <Save size={16} aria-hidden="true" />
          ) : (
            <UserPlus size={16} aria-hidden="true" />
          )}
          <span>
            {saving
              ? "Menyimpan..."
              : mode === "edit"
                ? "Simpan Perubahan"
                : "Tambah Pelanggan"}
          </span>
        </button>
      </div>
    </form>
  );
}
