"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, FileSpreadsheet, Loader2 } from "lucide-react";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import EmptyState from "@/components/admin/ui/EmptyState";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { formatIdr } from "@/lib/billing/format";

function addDaysIso(days = 7) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function InvoiceCreator({
  quotations = [],
  initialQuotationId = "",
  existingInvoicesByQuotation = {},
  businessSettings = null,
}) {
  const router = useRouter();
  const [selectedQuotationId, setSelectedQuotationId] = useState(
    initialQuotationId || quotations[0]?.id || "",
  );
  const [invoiceType, setInvoiceType] = useState("dp");
  const [milestoneLabel, setMilestoneLabel] = useState("");
  const [percentage, setPercentage] = useState(30);
  const [customAmountIdr, setCustomAmountIdr] = useState("");
  const [dueDate, setDueDate] = useState(addDaysIso(7));
  const [notes, setNotes] = useState("");
  const [termsAndConditions, setTermsAndConditions] = useState(
    businessSettings?.default_invoice_terms || "",
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const quotation = quotations.find((q) => q.id === selectedQuotationId) || null;
  const invoicedInfo = useMemo(() => {
    if (!quotation) return { invoiced: 0, remaining: 0, count: 0, hasFull: false };
    const list = (existingInvoicesByQuotation[quotation.id] || []).filter(
      (i) => !["cancelled", "expired"].includes(i.status),
    );
    const invoiced = list.reduce((sum, i) => sum + Number(i.total_idr || 0), 0);
    const remaining = Math.max(0, Number(quotation.total_idr || 0) - invoiced);
    const hasFull = list.some((i) => i.invoice_type === "full");
    return { invoiced, remaining, count: list.length, hasFull };
  }, [quotation, existingInvoicesByQuotation]);

  const previewAmount = useMemo(() => {
    if (!quotation) return 0;
    if (invoiceType === "full") return Number(quotation.total_idr || 0);
    if (invoiceType === "final") {
      return customAmountIdr !== "" ? Number(customAmountIdr) : invoicedInfo.remaining;
    }
    if (customAmountIdr !== "") return Number(customAmountIdr);
    return Math.round((Number(quotation.total_idr || 0) * (Number(percentage) || 0)) / 100);
  }, [quotation, invoiceType, percentage, customAmountIdr, invoicedInfo]);

  const paymentTerms = Array.isArray(quotation?.payment_terms)
    ? quotation.payment_terms
    : [];

  function applyTermPreset(term, idx) {
    setInvoiceType(
      idx === 0 && quotation?.payment_scheme === "dp"
        ? "dp"
        : idx === paymentTerms.length - 1
          ? "final"
          : "milestone",
    );
    setMilestoneLabel(term.label || "");
    setPercentage(Number(term.percentage || 0));
    setCustomAmountIdr(term.amountIdr !== undefined ? String(term.amountIdr) : "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!quotation) return;
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/quotations/${quotation.id}/convert`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoiceType,
            milestoneLabel: milestoneLabel || null,
            percentage:
              invoiceType === "full" || invoiceType === "final"
                ? null
                : Number(percentage),
            customAmountIdr:
              customAmountIdr === "" ? null : Math.round(Number(customAmountIdr)),
            dueDate,
            notes,
            termsAndConditions,
          }),
        },
      );

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal membuat invoice dari quotation.",
        });
        return;
      }

      router.push(`/admin/invoices/${payload.data.invoice.id}`);
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  if (quotations.length === 0) {
    return (
      <section className="admin-card">
        <EmptyState
          icon={FileSpreadsheet}
          title="Belum ada quotation siap ditagihkan"
          description="Pastikan pelanggan sudah menyetujui quotation melalui tautan publik sebelum menerbitkan invoice."
          actionLabel="Lihat Quotations"
          actionHref="/admin/quotations"
        />
      </section>
    );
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

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Pilih Quotation yang Disetujui</h2>
        </div>
        <div className="admin-field">
          <label htmlFor="inv-qt">
            Quotation
            <span className="admin-req" aria-hidden="true">*</span>
          </label>
          <CustomSelect
            id="inv-qt"
            required
            value={selectedQuotationId}
            ariaLabel="Pilih quotation"
            onChange={(val) => {
              setSelectedQuotationId(val);
              const nextQ = quotations.find((q) => q.id === val);
              if (nextQ) {
                setInvoiceType(nextQ.payment_scheme === "full" ? "full" : "dp");
                setPercentage(nextQ.dp_percentage || 30);
                setCustomAmountIdr("");
                setMilestoneLabel("");
              }
            }}
            options={quotations.map((q) => ({
              value: q.id,
              label: `${q.quotation_number} — ${q.project_name} (${formatIdr(q.total_idr)})`,
            }))}
          />
        </div>

        {quotation && (
          <dl className="admin-dl" style={{ marginTop: 14 }}>
            <dt>Nilai Quotation</dt>
            <dd className="admin-mono">{formatIdr(quotation.total_idr)}</dd>
            <dt>Sudah Ditagihkan</dt>
            <dd className="admin-mono">
              {formatIdr(invoicedInfo.invoiced)} ({invoicedInfo.count} invoice aktif)
            </dd>
            <dt>Sisa Dapat Ditagihkan</dt>
            <dd className="admin-mono" style={{ fontWeight: 700, color: "var(--a-ink)" }}>
              {formatIdr(invoicedInfo.remaining)}
            </dd>
          </dl>
        )}

        {invoicedInfo.hasFull && (
          <div style={{ marginTop: 14 }}>
            <ToastBanner tone="warning">
              Quotation ini sudah memiliki invoice Full Payment aktif. Tidak dapat membuat invoice ganda.
            </ToastBanner>
          </div>
        )}

        {paymentTerms.length > 0 && !invoicedInfo.hasFull && (
          <div style={{ marginTop: 16 }}>
            <span className="admin-kpi-label">Preset dari jadwal quotation:</span>
            <div className="admin-actions" style={{ marginTop: 8 }}>
              {paymentTerms.map((term, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={() => applyTermPreset(term, idx)}
                >
                  {term.label} ({formatIdr(term.amountIdr)})
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Detail Tagihan Invoice</h2>
        </div>
        <div className="admin-form">
          <div className="admin-grid-2">
            <div className="admin-field">
              <label htmlFor="inv-type">Jenis invoice</label>
              <CustomSelect
                id="inv-type"
                value={invoiceType}
                onChange={(val) => setInvoiceType(val)}
                ariaLabel="Jenis invoice"
                options={[
                  { value: "full", label: "Full Payment (100%)" },
                  { value: "dp", label: "Down Payment (DP)" },
                  { value: "milestone", label: "Milestone / Termin" },
                  { value: "final", label: "Final Payment (Pelunasan)" },
                ]}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="inv-due">
                Tanggal jatuh tempo
                <span className="admin-req" aria-hidden="true">*</span>
              </label>
              <input
                id="inv-due"
                type="date"
                className="admin-input"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="inv-label">Label tagihan (opsional)</label>
            <input
              id="inv-label"
              type="text"
              className="admin-input"
              placeholder="Contoh: Down Payment 30% / Termin 2"
              value={milestoneLabel}
              onChange={(e) => setMilestoneLabel(e.target.value)}
            />
          </div>

          {["dp", "milestone"].includes(invoiceType) && (
            <div className="admin-grid-2">
              <div className="admin-field">
                <label htmlFor="inv-pct">Persentase dari quotation (%)</label>
                <input
                  id="inv-pct"
                  type="number"
                  min="1"
                  max="100"
                  className="admin-input admin-mono"
                  value={percentage}
                  onChange={(e) => setPercentage(e.target.value)}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="inv-custom">Nominal khusus IDR (opsional)</label>
                <input
                  id="inv-custom"
                  type="number"
                  min="1"
                  step="1"
                  className="admin-input admin-mono"
                  placeholder="Kosongkan untuk hitung otomatis dari %"
                  value={customAmountIdr}
                  onChange={(e) => setCustomAmountIdr(e.target.value)}
                />
              </div>
            </div>
          )}

          {invoiceType === "final" && (
            <div className="admin-field">
              <label htmlFor="inv-final-amt">Nominal pelunasan IDR (opsional)</label>
              <input
                id="inv-final-amt"
                type="number"
                min="1"
                step="1"
                className="admin-input admin-mono"
                placeholder={`Default: seluruh sisa (${formatIdr(invoicedInfo.remaining)})`}
                value={customAmountIdr}
                onChange={(e) => setCustomAmountIdr(e.target.value)}
              />
            </div>
          )}

          <ToastBanner tone="info">
            Perkiraan nominal invoice:{" "}
            <strong className="admin-mono">{formatIdr(previewAmount)}</strong>{" "}
            (validasi batas sisa quotation dilakukan ulang di server).
          </ToastBanner>

          <div className="admin-field">
            <label htmlFor="inv-notes">Catatan invoice (opsional)</label>
            <textarea
              id="inv-notes"
              className="admin-textarea"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="inv-terms">Syarat &amp; ketentuan</label>
            <textarea
              id="inv-terms"
              className="admin-textarea"
              rows={3}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
            />
          </div>

          <div className="admin-actions">
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={saving || invoicedInfo.hasFull || invoicedInfo.remaining <= 0}
            >
              {saving ? (
                <Loader2 size={16} className="admin-spin" aria-hidden="true" />
              ) : (
                <FilePlus2 size={16} aria-hidden="true" />
              )}
              <span>{saving ? "Membuat Invoice..." : "Terbitkan Draft Invoice"}</span>
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}
