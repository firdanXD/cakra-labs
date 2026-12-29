"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import ToastBanner from "@/components/admin/ui/ToastBanner";

export default function BusinessSettingsForm({ initialSettings = null }) {
  const router = useRouter();
  const [form, setForm] = useState({
    companyName: initialSettings?.company_name || "Cakra Labs",
    companyTagline: initialSettings?.company_tagline || "",
    companyEmail: initialSettings?.company_email || "",
    companyWhatsapp: initialSettings?.company_whatsapp || "",
    companyAddress: initialSettings?.company_address || "",
    taxId: initialSettings?.tax_id || "",
    defaultTaxEnabled: Boolean(initialSettings?.default_tax_enabled),
    defaultTaxRate: initialSettings?.default_tax_rate ?? 0,
    defaultDpPercentage: initialSettings?.default_dp_percentage ?? 30,
    defaultQuotationValidityDays:
      initialSettings?.default_quotation_validity_days ?? 14,
    defaultQuotationTerms: initialSettings?.default_quotation_terms || "",
    defaultInvoiceTerms: initialSettings?.default_invoice_terms || "",
    paymentInstructions: initialSettings?.payment_instructions || "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal menyimpan pengaturan bisnis.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: "Pengaturan bisnis berhasil disimpan ke Supabase.",
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="admin-form-section">
        <span className="admin-form-section-title">Identitas Perusahaan</span>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="set-name">
              Nama perusahaan
              <span className="admin-req" aria-hidden="true">*</span>
            </label>
            <input
              id="set-name"
              type="text"
              className="admin-input"
              required
              value={form.companyName}
              onChange={(e) => update("companyName", e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="set-tagline">Tagline singkat</label>
            <input
              id="set-tagline"
              type="text"
              className="admin-input"
              value={form.companyTagline}
              onChange={(e) => update("companyTagline", e.target.value)}
            />
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="set-email">Email bisnis</label>
            <input
              id="set-email"
              type="email"
              className="admin-input"
              placeholder="halo@cakralabs.id"
              value={form.companyEmail}
              onChange={(e) => update("companyEmail", e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="set-wa">Nomor WhatsApp</label>
            <input
              id="set-wa"
              type="tel"
              className="admin-input admin-mono"
              placeholder="628..."
              value={form.companyWhatsapp}
              onChange={(e) => update("companyWhatsapp", e.target.value)}
            />
          </div>
        </div>

        <div className="admin-field">
          <label htmlFor="set-address">Alamat bisnis</label>
          <textarea
            id="set-address"
            className="admin-textarea"
            rows={2}
            placeholder="Alamat yang ditampilkan pada quotation dan invoice resmi."
            value={form.companyAddress}
            onChange={(e) => update("companyAddress", e.target.value)}
          />
        </div>

        <div className="admin-field" style={{ maxWidth: 340 }}>
          <label htmlFor="set-taxid">NPWP / Tax ID (opsional)</label>
          <input
            id="set-taxid"
            type="text"
            className="admin-input admin-mono"
            value={form.taxId}
            onChange={(e) => update("taxId", e.target.value)}
          />
        </div>
      </div>

      <div className="admin-form-section">
        <span className="admin-form-section-title">Default Dokumen &amp; Pajak</span>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="set-dp">Default persentase DP (%)</label>
            <input
              id="set-dp"
              type="number"
              min="0"
              max="100"
              className="admin-input admin-mono"
              value={form.defaultDpPercentage}
              onChange={(e) => update("defaultDpPercentage", e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="set-validity">Masa berlaku quotation (hari)</label>
            <input
              id="set-validity"
              type="number"
              min="1"
              max="365"
              className="admin-input admin-mono"
              value={form.defaultQuotationValidityDays}
              onChange={(e) => update("defaultQuotationValidityDays", e.target.value)}
            />
          </div>
        </div>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={form.defaultTaxEnabled}
            onChange={(e) => update("defaultTaxEnabled", e.target.checked)}
          />
          <span>Aktifkan pajak secara default pada dokumen baru</span>
        </label>

        <div className="admin-field" style={{ maxWidth: 260 }}>
          <label htmlFor="set-taxrate">Default tarif pajak (%)</label>
          <input
            id="set-taxrate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            className="admin-input admin-mono"
            value={form.defaultTaxRate}
            onChange={(e) => update("defaultTaxRate", e.target.value)}
          />
        </div>
      </div>

      <div className="admin-form-section">
        <span className="admin-form-section-title">Syarat &amp; Instruksi Pembayaran</span>
        <div className="admin-field">
          <label htmlFor="set-qterms">Default syarat &amp; ketentuan quotation</label>
          <textarea
            id="set-qterms"
            className="admin-textarea"
            rows={3}
            value={form.defaultQuotationTerms}
            onChange={(e) => update("defaultQuotationTerms", e.target.value)}
          />
        </div>

        <div className="admin-field">
          <label htmlFor="set-iterms">Default syarat &amp; ketentuan invoice</label>
          <textarea
            id="set-iterms"
            className="admin-textarea"
            rows={3}
            value={form.defaultInvoiceTerms}
            onChange={(e) => update("defaultInvoiceTerms", e.target.value)}
          />
        </div>

        <div className="admin-field">
          <label htmlFor="set-payinfo">
            Informasi rekening / metode pembayaran (ditampilkan di invoice &amp; PDF)
          </label>
          <textarea
            id="set-payinfo"
            className="admin-textarea"
            rows={3}
            placeholder="Contoh: Pembayaran resmi melalui Midtrans Snap (QRIS, Virtual Account, GoPay) pada tautan invoice."
            value={form.paymentInstructions}
            onChange={(e) => update("paymentInstructions", e.target.value)}
          />
        </div>
      </div>

      <div className="admin-actions">
        <button
          type="submit"
          className="admin-btn admin-btn--primary"
          disabled={saving}
        >
          {saving ? (
            <Loader2 size={16} className="admin-spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan Bisnis"}</span>
        </button>
      </div>
    </form>
  );
}
