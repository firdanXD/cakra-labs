"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { formatIdr } from "@/lib/billing/format";

function emptyItem() {
  return {
    itemName: "",
    description: "",
    quantity: 1,
    unit: "paket",
    unitPriceIdr: 0,
  };
}

function emptyTerm(index) {
  return {
    label: `Termin ${index + 1}`,
    percentage: 0,
    dueDescription: "",
  };
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + Number(days || 14));
  return d.toISOString().slice(0, 10);
}

export default function QuotationEditor({
  mode = "create",
  clients = [],
  categories = [],
  businessSettings = null,
  initialInquiry = null,
  initialQuotation = null,
  initialItems = [],
}) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  const [clientId, setClientId] = useState(
    initialQuotation?.client_id || initialInquiry?.client_id || clients[0]?.id || "",
  );
  const [serviceCategoryId, setServiceCategoryId] = useState(
    initialQuotation?.service_category_id ||
      initialInquiry?.service_category_id ||
      "",
  );
  const [serviceType, setServiceType] = useState(
    initialQuotation?.service_type || initialInquiry?.service_type || "",
  );
  const [quotationDate, setQuotationDate] = useState(
    initialQuotation?.quotation_date || today,
  );
  const [validUntil, setValidUntil] = useState(
    initialQuotation?.valid_until
      ? String(initialQuotation.valid_until).slice(0, 10)
      : addDaysIso(businessSettings?.default_quotation_validity_days || 14),
  );
  const [projectName, setProjectName] = useState(
    initialQuotation?.project_name ||
      (initialInquiry
        ? `${initialInquiry.service_type} - ${initialInquiry.company_name || initialInquiry.full_name}`
        : ""),
  );
  const [scopeDescription, setScopeDescription] = useState(
    initialQuotation?.scope_description ||
      initialInquiry?.project_description ||
      "",
  );
  const [estimatedDuration, setEstimatedDuration] = useState(
    initialQuotation?.estimated_duration ||
      initialInquiry?.target_completion ||
      "",
  );
  const [customerNotes, setCustomerNotes] = useState(
    initialQuotation?.customer_notes || "",
  );
  const [internalNotes, setInternalNotes] = useState(
    initialQuotation?.internal_notes || "",
  );
  const [termsAndConditions, setTermsAndConditions] = useState(
    initialQuotation?.terms_and_conditions ||
      businessSettings?.default_quotation_terms ||
      "",
  );
  const [items, setItems] = useState(
    initialItems.length > 0
      ? initialItems.map((it) => ({
          itemName: it.item_name || "",
          description: it.description || "",
          quantity: Number(it.quantity || 1),
          unit: it.unit || "paket",
          unitPriceIdr: Number(it.unit_price_idr || 0),
        }))
      : [emptyItem()],
  );
  const [discountIdr, setDiscountIdr] = useState(
    Number(initialQuotation?.discount_idr || 0),
  );
  const [taxEnabled, setTaxEnabled] = useState(
    initialQuotation
      ? Boolean(initialQuotation.tax_enabled)
      : Boolean(businessSettings?.default_tax_enabled),
  );
  const [taxRate, setTaxRate] = useState(
    initialQuotation
      ? Number(initialQuotation.tax_rate || 0)
      : Number(businessSettings?.default_tax_rate || 11),
  );
  const [paymentScheme, setPaymentScheme] = useState(
    initialQuotation?.payment_scheme || "dp",
  );
  const [dpPercentage, setDpPercentage] = useState(
    initialQuotation?.dp_percentage ??
      businessSettings?.default_dp_percentage ??
      30,
  );
  const [paymentTerms, setPaymentTerms] = useState(
    Array.isArray(initialQuotation?.payment_terms) &&
      initialQuotation.payment_terms.length > 0 &&
      initialQuotation.payment_scheme === "milestone"
      ? initialQuotation.payment_terms.map((t) => ({
          label: t.label || "",
          percentage: Number(t.percentage || 0),
          dueDescription: t.dueDescription || "",
        }))
      : [
          { label: "DP Tahap 1", percentage: 30, dueDescription: "Saat disetujui" },
          { label: "Termin 2", percentage: 40, dueDescription: "Versi pratinjau" },
          { label: "Pelunasan", percentage: 30, dueDescription: "Sebelum serah terima" },
        ],
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const selectedClient = clients.find((c) => c.id === clientId);

  const summary = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unitPriceIdr) || 0;
      return sum + Math.round(qty * price);
    }, 0);
    const discount = Math.min(Math.max(0, Math.round(Number(discountIdr) || 0)), subtotal);
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxEnabled
      ? Math.round((taxable * Math.max(0, Number(taxRate) || 0)) / 100)
      : 0;
    const total = taxable + tax;
    const milestonePctTotal = paymentTerms.reduce(
      (sum, t) => sum + (Number(t.percentage) || 0),
      0,
    );
    return { subtotal, discount, tax, total, milestonePctTotal };
  }, [items, discountIdr, taxEnabled, taxRate, paymentTerms]);

  function updateItem(index, field, value) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  }

  function addItem() {
    setItems((prev) => [...prev, emptyItem()]);
  }

  function removeItem(index) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  function updateTerm(index, field, value) {
    setPaymentTerms((prev) =>
      prev.map((term, i) => (i === index ? { ...term, [field]: value } : term)),
    );
  }

  function addTerm() {
    setPaymentTerms((prev) => [...prev, emptyTerm(prev.length)]);
  }

  function removeTerm(index) {
    setPaymentTerms((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev,
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const endpoint =
        mode === "edit"
          ? `/api/admin/quotations/${initialQuotation.id}`
          : "/api/admin/quotations";
      const response = await fetch(endpoint, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          inquiryId: initialInquiry?.id || initialQuotation?.inquiry_id || null,
          serviceCategoryId: serviceCategoryId || null,
          serviceType: serviceType || null,
          quotationDate,
          validUntil,
          projectName,
          scopeDescription,
          estimatedDuration,
          customerNotes,
          internalNotes,
          termsAndConditions,
          items: items.map((item) => ({
            itemName: item.itemName,
            description: item.description,
            quantity: Number(item.quantity),
            unit: item.unit || "paket",
            unitPriceIdr: Math.round(Number(item.unitPriceIdr)),
          })),
          discountIdr: Math.round(Number(discountIdr) || 0),
          taxEnabled,
          taxRate: Number(taxRate) || 0,
          paymentScheme,
          dpPercentage: Math.round(Number(dpPercentage) || 0),
          paymentTerms:
            paymentScheme === "milestone"
              ? paymentTerms.map((t) => ({
                  label: t.label,
                  percentage: Number(t.percentage),
                  dueDescription: t.dueDescription,
                }))
              : [],
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        const detailMsg = Array.isArray(payload?.error?.details)
          ? payload.error.details.map((d) => d.message).join(" ")
          : "";
        setFeedback({
          tone: "error",
          text:
            [payload?.error?.message, detailMsg].filter(Boolean).join(" ") ||
            "Gagal menyimpan quotation.",
        });
        return;
      }

      if (mode === "edit") {
        setFeedback({
          tone: "success",
          text: "Draft quotation berhasil diperbarui.",
        });
        router.refresh();
      } else {
        router.push(`/admin/quotations/${payload.data.quotation.id}`);
        router.refresh();
      }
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

      {clients.length === 0 && (
        <ToastBanner tone="warning">
          Belum ada data pelanggan di database. Tambahkan pelanggan terlebih dahulu
          di menu <strong>Clients</strong> sebelum membuat quotation.
        </ToastBanner>
      )}

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Informasi Pelanggan</h2>
        </div>
        <div className="admin-field">
          <label htmlFor="qt-client">
            Pilih pelanggan
            <span className="admin-req" aria-hidden="true">*</span>
          </label>
          <CustomSelect
            id="qt-client"
            required
            value={clientId}
            onChange={(val) => setClientId(val)}
            placeholder="-- Pilih pelanggan --"
            ariaLabel="Pilih pelanggan"
            options={[
              { value: "", label: "-- Pilih pelanggan --" },
              ...clients.map((c) => ({
                value: c.id,
                label: c.company_name ? `${c.name} — ${c.company_name}` : c.name,
              })),
            ]}
          />
        </div>

        {selectedClient && (
          <dl className="admin-dl" style={{ marginTop: 14 }}>
            <dt>Nama</dt>
            <dd>{selectedClient.name}</dd>
            <dt>Perusahaan</dt>
            <dd>{selectedClient.company_name || "-"}</dd>
            <dt>Email</dt>
            <dd>{selectedClient.email || "-"}</dd>
            <dt>WhatsApp</dt>
            <dd className="admin-mono">{selectedClient.phone || "-"}</dd>
          </dl>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Informasi Proyek &amp; Tanggal</h2>
        </div>
        <div className="admin-form">
          <div className="admin-field">
            <label htmlFor="qt-project">
              Nama proyek
              <span className="admin-req" aria-hidden="true">*</span>
            </label>
            <input
              id="qt-project"
              type="text"
              className="admin-input"
              required
              placeholder="Contoh: Pengembangan Website Bisnis"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>

          <div className="admin-grid-2">
            <div className="admin-field">
              <label htmlFor="qt-category">Kategori layanan</label>
              <CustomSelect
                id="qt-category"
                value={serviceCategoryId}
                placeholder="-- Pilih kategori (opsional) --"
                ariaLabel="Kategori layanan"
                onChange={(val) => {
                  setServiceCategoryId(val);
                  const cat = categories.find((c) => c.id === val);
                  if (cat) setServiceType(cat.name);
                }}
                options={[
                  { value: "", label: "-- Pilih kategori (opsional) --" },
                  ...categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  })),
                ]}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="qt-duration">Estimasi waktu pengerjaan</label>
              <input
                id="qt-duration"
                type="text"
                className="admin-input"
                placeholder="Contoh: 2-3 minggu kerja"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-grid-2">
            <div className="admin-field">
              <label htmlFor="qt-date">
                Tanggal quotation
                <span className="admin-req" aria-hidden="true">*</span>
              </label>
              <input
                id="qt-date"
                type="date"
                className="admin-input"
                required
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="qt-valid">
                Berlaku hingga
                <span className="admin-req" aria-hidden="true">*</span>
              </label>
              <input
                id="qt-valid"
                type="date"
                className="admin-input"
                required
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="qt-scope">Deskripsi pekerjaan / ruang lingkup</label>
            <textarea
              id="qt-scope"
              className="admin-textarea"
              rows={3}
              value={scopeDescription}
              onChange={(e) => setScopeDescription(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Rincian Item Pekerjaan ({items.length})</h2>
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={addItem}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Tambah Item</span>
          </button>
        </div>

        <div style={{ display: "grid", gap: 14 }}>
          {items.map((item, idx) => {
            const lineSubtotal = Math.round(
              (Number(item.quantity) || 0) * (Number(item.unitPriceIdr) || 0),
            );
            return (
              <div key={idx} className="admin-item-box">
                <div className="admin-grid-2">
                  <div className="admin-field">
                    <label>
                      Nama pekerjaan #{idx + 1}
                      <span className="admin-req" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="text"
                      className="admin-input"
                      required
                      placeholder="Contoh: Desain UI/UX & Frontend"
                      value={item.itemName}
                      onChange={(e) => updateItem(idx, "itemName", e.target.value)}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Deskripsi (opsional)</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Detail fitur atau deliverable"
                      value={item.description}
                      onChange={(e) => updateItem(idx, "description", e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-item-grid">
                  <div className="admin-field">
                    <label>
                      Qty<span className="admin-req" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      className="admin-input admin-mono"
                      required
                      value={item.quantity}
                      onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                    />
                  </div>
                  <div className="admin-field">
                    <label>
                      Satuan<span className="admin-req" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="text"
                      className="admin-input"
                      required
                      value={item.unit}
                      onChange={(e) => updateItem(idx, "unit", e.target.value)}
                    />
                  </div>
                  <div className="admin-field">
                    <label>
                      Harga satuan (IDR)
                      <span className="admin-req" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="admin-input admin-mono"
                      required
                      value={item.unitPriceIdr}
                      onChange={(e) => updateItem(idx, "unitPriceIdr", e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger-outline"
                    disabled={items.length === 1}
                    onClick={() => removeItem(idx)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>

                <div className="admin-muted" style={{ textAlign: "right" }}>
                  Subtotal item:{" "}
                  <strong className="admin-mono" style={{ color: "var(--a-ink)" }}>
                    {formatIdr(lineSubtotal)}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="admin-split">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Skema Pembayaran</h2>
          </div>
          <div className="admin-form">
            <div className="admin-field">
              <label htmlFor="qt-scheme">Pilih skema</label>
              <CustomSelect
                id="qt-scheme"
                value={paymentScheme}
                onChange={(val) => setPaymentScheme(val)}
                ariaLabel="Pilih skema pembayaran"
                options={[
                  { value: "full", label: "Full Payment (100%)" },
                  { value: "dp", label: "Down Payment (DP + Pelunasan)" },
                  { value: "milestone", label: "Milestone / Termin Bertahap" },
                ]}
              />
            </div>

            {paymentScheme === "dp" && (
              <div className="admin-field">
                <label htmlFor="qt-dp">Persentase DP (%)</label>
                <input
                  id="qt-dp"
                  type="number"
                  min="1"
                  max="99"
                  className="admin-input admin-mono"
                  value={dpPercentage}
                  onChange={(e) => setDpPercentage(e.target.value)}
                />
                <span className="admin-field-hint">
                  DP:{" "}
                  <strong className="admin-mono">
                    {formatIdr(Math.round((summary.total * (Number(dpPercentage) || 0)) / 100))}
                  </strong>{" "}
                  · Pelunasan:{" "}
                  <strong className="admin-mono">
                    {formatIdr(
                      Math.max(
                        0,
                        summary.total -
                          Math.round((summary.total * (Number(dpPercentage) || 0)) / 100),
                      ),
                    )}
                  </strong>
                </span>
              </div>
            )}

            {paymentScheme === "milestone" && (
              <div style={{ display: "grid", gap: 10 }}>
                {paymentTerms.map((term, idx) => (
                  <div key={idx} className="admin-term-grid">
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Nama termin"
                      aria-label={`Nama termin ${idx + 1}`}
                      required
                      value={term.label}
                      onChange={(e) => updateTerm(idx, "label", e.target.value)}
                    />
                    <input
                      type="number"
                      min="1"
                      max="100"
                      className="admin-input admin-mono"
                      placeholder="%"
                      aria-label={`Persentase termin ${idx + 1}`}
                      required
                      value={term.percentage}
                      onChange={(e) => updateTerm(idx, "percentage", e.target.value)}
                    />
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Keterangan waktu"
                      aria-label={`Keterangan termin ${idx + 1}`}
                      value={term.dueDescription}
                      onChange={(e) => updateTerm(idx, "dueDescription", e.target.value)}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger-outline admin-btn--icon"
                      disabled={paymentTerms.length === 1}
                      aria-label={`Hapus termin ${idx + 1}`}
                      onClick={() => removeTerm(idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--secondary admin-btn--sm"
                    onClick={addTerm}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Tambah Termin</span>
                  </button>
                  <span
                    className={
                      summary.milestonePctTotal > 100
                        ? "admin-field-error"
                        : "admin-muted"
                    }
                  >
                    Total termin: {summary.milestonePctTotal}% (maks 100%)
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Ringkasan Biaya (IDR)</h2>
          </div>
          <div className="admin-form">
            <div className="admin-field">
              <label htmlFor="qt-discount">Diskon (IDR)</label>
              <input
                id="qt-discount"
                type="number"
                min="0"
                step="1"
                className="admin-input admin-mono"
                value={discountIdr}
                onChange={(e) => setDiscountIdr(e.target.value)}
              />
            </div>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
              />
              <span>Kenakan pajak pada quotation ini</span>
            </label>

            {taxEnabled && (
              <div className="admin-field">
                <label htmlFor="qt-taxrate">Tarif pajak (%)</label>
                <input
                  id="qt-taxrate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="admin-input admin-mono"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                />
              </div>
            )}

            <hr className="admin-divider" />
            <dl className="admin-dl">
              <dt>Subtotal</dt>
              <dd className="admin-mono">{formatIdr(summary.subtotal)}</dd>
              <dt>Diskon</dt>
              <dd className="admin-mono">- {formatIdr(summary.discount)}</dd>
              {taxEnabled && (
                <>
                  <dt>Pajak ({taxRate}%)</dt>
                  <dd className="admin-mono">{formatIdr(summary.tax)}</dd>
                </>
              )}
              <dt style={{ color: "var(--a-ink)" }}>Grand Total</dt>
              <dd
                className="admin-mono"
                style={{ fontWeight: 700, fontSize: 18, color: "var(--a-ink)" }}
              >
                {formatIdr(summary.total)}
              </dd>
            </dl>
            <p className="admin-field-hint">
              Perhitungan akhir akan divalidasi dan dihitung ulang secara
              otoritatif di server menggunakan integer Rupiah.
            </p>
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Syarat, Ketentuan &amp; Catatan</h2>
        </div>
        <div className="admin-form">
          <div className="admin-field">
            <label htmlFor="qt-terms">Syarat &amp; ketentuan</label>
            <textarea
              id="qt-terms"
              className="admin-textarea"
              rows={3}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
            />
          </div>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label htmlFor="qt-cust-notes">Catatan untuk pelanggan</label>
              <textarea
                id="qt-cust-notes"
                className="admin-textarea"
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="qt-int-notes">Catatan internal admin</label>
              <textarea
                id="qt-int-notes"
                className="admin-textarea"
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-actions">
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={saving || clients.length === 0}
            >
              {saving ? (
                <Loader2 size={16} className="admin-spin" aria-hidden="true" />
              ) : (
                <Save size={16} aria-hidden="true" />
              )}
              <span>
                {saving
                  ? "Menyimpan..."
                  : mode === "edit"
                    ? "Simpan Perubahan Draft"
                    : "Simpan sebagai Draft Quotation"}
              </span>
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}
