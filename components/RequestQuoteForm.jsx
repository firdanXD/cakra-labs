"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { createWhatsappUrl } from "@/components/whatsapp";
import { getPublicServicePricingSummary } from "@/lib/services/pricing-display";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  whatsapp: "",
  companyName: "",
  serviceKey: "",
  projectDescription: "",
  requiredFeatures: "",
  referenceUrl: "",
  estimatedBudget: "",
  targetCompletion: "",
  additionalNotes: "",
  websiteHp: "",
};

export default function RequestQuoteForm({
  categories = [],
  initialServiceSlug = "",
  supabaseReady = true,
}) {
  const initialKey = useMemo(() => {
    if (!categories.length) return "";
    if (initialServiceSlug) {
      const normalized = initialServiceSlug.toLowerCase();
      const matched = categories.find(
        (cat) =>
          cat.slug.toLowerCase() === normalized ||
          cat.name.toLowerCase().includes(normalized),
      );
      if (matched) return matched.slug;
    }
    return categories[0].slug;
  }, [categories, initialServiceSlug]);

  const [form, setForm] = useState({ ...INITIAL_FORM, serviceKey: initialKey });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);

  const selectedCategory = categories.find((cat) => cat.slug === form.serviceKey);
  const selectedPricing = selectedCategory
    ? getPublicServicePricingSummary(selectedCategory)
    : null;

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          whatsapp: form.whatsapp,
          companyName: form.companyName,
          serviceCategoryId: selectedCategory?.id || null,
          serviceType: selectedCategory?.name || form.serviceKey,
          projectDescription: form.projectDescription,
          requiredFeatures: form.requiredFeatures,
          referenceUrl: form.referenceUrl,
          estimatedBudget: form.estimatedBudget,
          targetCompletion: form.targetCompletion,
          additionalNotes: form.additionalNotes,
          websiteHp: form.websiteHp,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.ok) {
        const nextFieldErrors = {};
        if (Array.isArray(payload?.error?.details)) {
          for (const item of payload.error.details) {
            if (item.field) nextFieldErrors[item.field] = item.message;
          }
        }
        setFieldErrors(nextFieldErrors);
        setErrorMessage(
          payload?.error?.message ||
            "Gagal mengirim permintaan penawaran. Periksa kembali isian Anda.",
        );
        return;
      }

      setSubmitted(payload.data.inquiry);
      setForm({ ...INITIAL_FORM, serviceKey: initialKey });
    } catch {
      setErrorMessage(
        "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    const waText = `Halo Cakra Labs, saya baru mengirim permintaan penawaran dengan nomor ${submitted.inquiryNumber} untuk layanan ${submitted.serviceType}.`;
    return (
      <div className="rq-confirm" role="status" aria-live="polite">
        <span className="rq-confirm-number">{submitted.inquiryNumber}</span>
        <h2>Permintaan penawaran Anda sudah kami terima</h2>
        <p>
          Terima kasih, <strong>{submitted.fullName}</strong>. Tim Cakra Labs
          akan meninjau kebutuhan proyek Anda dan menyusun dokumen penawaran
          (quotation) resmi sesuai ruang lingkup yang diminta.
        </p>
        <div className="rq-confirm-meta">
          <div>
            <strong>Layanan:</strong> {submitted.serviceType}
          </div>
          <div>
            <strong>Email konfirmasi tujuan:</strong> {submitted.email}
          </div>
          <div>
            <strong>Status saat ini:</strong> Menunggu peninjauan tim
          </div>
        </div>
        <p>
          Tidak ada pembayaran yang dibuat pada tahap ini. Pembayaran baru dapat
          dilakukan setelah Anda menyetujui quotation dan invoice resmi
          diterbitkan.
        </p>
        <div className="rq-confirm-actions">
          <a className="btn btn-dark" href={createWhatsappUrl(waText)}>
            Konfirmasi via WhatsApp
          </a>
          <button
            type="button"
            className="btn btn-light"
            onClick={() => setSubmitted(null)}
          >
            Ajukan permintaan lain
          </button>
          <Link className="btn btn-light" href="/">
            Kembali ke beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className="rq-form" onSubmit={handleSubmit} noValidate>
      {!supabaseReady && (
        <div className="rq-banner rq-banner--warning" role="note">
          <strong>Catatan sistem:</strong> Database Supabase belum
          dikonfigurasi pada environment ini. Pengiriman form akan aktif penuh
          setelah variabel Supabase diisi, atau Anda tetap dapat menghubungi
          kami melalui WhatsApp.
        </div>
      )}

      {errorMessage && (
        <div className="rq-banner rq-banner--error" role="alert">
          {errorMessage}
        </div>
      )}

      {/* Honeypot anti-spam */}
      <div className="rq-hp" aria-hidden="true">
        <label htmlFor="websiteHp">Website</label>
        <input
          id="websiteHp"
          name="websiteHp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.websiteHp}
          onChange={(e) => updateField("websiteHp", e.target.value)}
        />
      </div>

      <div className="rq-row">
        <div className="rq-field">
          <label htmlFor="rq-fullName">Nama lengkap</label>
          <input
            id="rq-fullName"
            name="fullName"
            type="text"
            className="rq-input"
            placeholder="Contoh: Budi Santoso"
            required
            value={form.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
          />
          {fieldErrors.fullName && (
            <span className="rq-error-text">{fieldErrors.fullName}</span>
          )}
        </div>

        <div className="rq-field">
          <label htmlFor="rq-email">Email aktif</label>
          <input
            id="rq-email"
            name="email"
            type="email"
            className="rq-input"
            placeholder="nama@bisnis.com"
            required
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
          />
          {fieldErrors.email && (
            <span className="rq-error-text">{fieldErrors.email}</span>
          )}
        </div>
      </div>

      <div className="rq-row">
        <div className="rq-field">
          <label htmlFor="rq-whatsapp">Nomor WhatsApp</label>
          <input
            id="rq-whatsapp"
            name="whatsapp"
            type="tel"
            className="rq-input"
            placeholder="0812-3456-7890"
            required
            value={form.whatsapp}
            onChange={(e) => updateField("whatsapp", e.target.value)}
          />
          {fieldErrors.whatsapp && (
            <span className="rq-error-text">{fieldErrors.whatsapp}</span>
          )}
        </div>

        <div className="rq-field">
          <label htmlFor="rq-companyName">
            Nama bisnis / perusahaan{" "}
            <span className="rq-optional">(opsional)</span>
          </label>
          <input
            id="rq-companyName"
            name="companyName"
            type="text"
            className="rq-input"
            placeholder="Contoh: Kopi Senja"
            value={form.companyName}
            onChange={(e) => updateField("companyName", e.target.value)}
          />
          {fieldErrors.companyName && (
            <span className="rq-error-text">{fieldErrors.companyName}</span>
          )}
        </div>
      </div>

      <div className="rq-field">
        <label htmlFor="rq-serviceType">Jenis layanan</label>
        <select
          id="rq-serviceType"
          name="serviceType"
          className="rq-select"
          required
          value={form.serviceKey}
          onChange={(e) => updateField("serviceKey", e.target.value)}
        >
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
        {selectedCategory && selectedPricing && (
          <p className="rq-hint">
            <strong>{selectedCategory.name}:</strong>{" "}
            {selectedCategory.description}{" "}
            {selectedPricing.confirmed
              ? `Estimasi: ${selectedPricing.priceLabel}${
                  selectedPricing.durationLabel
                    ? ` (${selectedPricing.durationLabel})`
                    : ""
                }.`
              : `${selectedPricing.priceLabel}.`}{" "}
            Harga akhir ditentukan setelah peninjauan kebutuhan pada dokumen
            quotation.
          </p>
        )}
        {fieldErrors.serviceType && (
          <span className="rq-error-text">{fieldErrors.serviceType}</span>
        )}
      </div>

      <div className="rq-field">
        <label htmlFor="rq-projectDescription">Deskripsi kebutuhan proyek</label>
        <textarea
          id="rq-projectDescription"
          name="projectDescription"
          className="rq-textarea"
          rows={4}
          required
          placeholder="Ceritakan tujuan website/aplikasi, target pengguna, dan alur utama yang diinginkan."
          value={form.projectDescription}
          onChange={(e) => updateField("projectDescription", e.target.value)}
        />
        {fieldErrors.projectDescription && (
          <span className="rq-error-text">
            {fieldErrors.projectDescription}
          </span>
        )}
      </div>

      <div className="rq-field">
        <label htmlFor="rq-requiredFeatures">
          Fitur yang dibutuhkan <span className="rq-optional">(opsional)</span>
        </label>
        <textarea
          id="rq-requiredFeatures"
          name="requiredFeatures"
          className="rq-textarea"
          rows={3}
          placeholder="Contoh: katalog produk, form pemesanan, login admin, laporan bulanan, pembayaran Midtrans."
          value={form.requiredFeatures}
          onChange={(e) => updateField("requiredFeatures", e.target.value)}
        />
        {fieldErrors.requiredFeatures && (
          <span className="rq-error-text">{fieldErrors.requiredFeatures}</span>
        )}
      </div>

      <div className="rq-row">
        <div className="rq-field">
          <label htmlFor="rq-referenceUrl">
            Referensi website / aplikasi{" "}
            <span className="rq-optional">(opsional)</span>
          </label>
          <input
            id="rq-referenceUrl"
            name="referenceUrl"
            type="url"
            className="rq-input"
            placeholder="https://contoh.com"
            value={form.referenceUrl}
            onChange={(e) => updateField("referenceUrl", e.target.value)}
          />
          {fieldErrors.referenceUrl && (
            <span className="rq-error-text">{fieldErrors.referenceUrl}</span>
          )}
        </div>

        <div className="rq-field">
          <label htmlFor="rq-estimatedBudget">
            Estimasi budget <span className="rq-optional">(opsional)</span>
          </label>
          <input
            id="rq-estimatedBudget"
            name="estimatedBudget"
            type="text"
            className="rq-input"
            placeholder="Contoh: Rp3.500.000 - Rp7.500.000"
            value={form.estimatedBudget}
            onChange={(e) => updateField("estimatedBudget", e.target.value)}
          />
          {fieldErrors.estimatedBudget && (
            <span className="rq-error-text">{fieldErrors.estimatedBudget}</span>
          )}
        </div>
      </div>

      <div className="rq-field">
        <label htmlFor="rq-targetCompletion">
          Target penyelesaian <span className="rq-optional">(opsional)</span>
        </label>
        <input
          id="rq-targetCompletion"
          name="targetCompletion"
          type="text"
          className="rq-input"
          placeholder="Contoh: 3 minggu / sebelum peluncuran produk bulan depan"
          value={form.targetCompletion}
          onChange={(e) => updateField("targetCompletion", e.target.value)}
        />
        {fieldErrors.targetCompletion && (
          <span className="rq-error-text">{fieldErrors.targetCompletion}</span>
        )}
      </div>

      <div className="rq-field">
        <label htmlFor="rq-additionalNotes">
          Catatan tambahan <span className="rq-optional">(opsional)</span>
        </label>
        <textarea
          id="rq-additionalNotes"
          name="additionalNotes"
          className="rq-textarea"
          rows={3}
          placeholder="Informasi lain yang perlu kami ketahui, seperti kesiapan logo, konten, atau domain."
          value={form.additionalNotes}
          onChange={(e) => updateField("additionalNotes", e.target.value)}
        />
        {fieldErrors.additionalNotes && (
          <span className="rq-error-text">{fieldErrors.additionalNotes}</span>
        )}
      </div>

      <div className="rq-submit-row">
        <button className="btn btn-dark" type="submit" disabled={submitting}>
          {submitting ? "Mengirim permintaan..." : "Kirim Permintaan Penawaran"}
        </button>
        <span className="rq-submit-note">
          Gratis konsultasi &amp; tanpa kewajiban pembayaran di awal. Mengacu
          pada{" "}
          <Link href="/terms" className="link">
            Syarat &amp; Ketentuan
          </Link>{" "}
          Cakra Labs.
        </span>
      </div>
    </form>
  );
}
