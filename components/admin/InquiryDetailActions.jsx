"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FilePlus2, Link2, Loader2, Save, UserPlus } from "lucide-react";
import CustomSelect from "@/components/admin/ui/CustomSelect";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { INQUIRY_STATUS_META } from "@/lib/billing/format";

const STATUS_OPTIONS = Object.entries(INQUIRY_STATUS_META);

export default function InquiryDetailActions({
  inquiry,
  clients = [],
  linkedClient = null,
}) {
  const router = useRouter();
  const [status, setStatus] = useState(inquiry.status);
  const [internalNotes, setInternalNotes] = useState(
    inquiry.internal_notes || "",
  );
  const [selectedClientId, setSelectedClientId] = useState(
    linkedClient?.id || "",
  );
  const [saving, setSaving] = useState(false);
  const [linking, setLinking] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function saveInquiry(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/inquiries/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          internalNotes,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal memperbarui inquiry.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: "Status dan catatan inquiry berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  async function linkExistingClient() {
    if (!selectedClientId) return;
    setLinking(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/inquiries/${inquiry.id}/link-client`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "existing",
            clientId: selectedClientId,
          }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal menghubungkan pelanggan.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: `Inquiry berhasil dihubungkan ke ${payload.data.client.name}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setLinking(false);
    }
  }

  async function createAndLinkClient() {
    setLinking(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/inquiries/${inquiry.id}/link-client`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "create_from_inquiry" }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal membuat data pelanggan.",
        });
        return;
      }

      setSelectedClientId(payload.data.client.id);
      setFeedback({
        tone: "success",
        text: `Pelanggan baru "${payload.data.client.name}" dibuat dan dihubungkan.`,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setLinking(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      )}

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Status &amp; Catatan Internal</h2>
        </div>
        <form className="admin-form" onSubmit={saveInquiry}>
          <div className="admin-field">
            <label htmlFor="inq-status">Status inquiry</label>
            <CustomSelect
              id="inq-status"
              value={status}
              onChange={(val) => setStatus(val)}
              ariaLabel="Status inquiry"
              options={STATUS_OPTIONS.map(([value, meta]) => ({
                value,
                label: meta.label,
              }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="inq-notes">Catatan internal admin</label>
            <textarea
              id="inq-notes"
              className="admin-textarea"
              rows={4}
              placeholder="Catatan hasil peninjauan, pertanyaan lanjutan, atau estimasi ruang lingkup."
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={saving}
            style={{ width: "100%" }}
          >
            {saving ? (
              <Loader2 size={16} className="admin-spin" aria-hidden="true" />
            ) : (
              <Save size={16} aria-hidden="true" />
            )}
            <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </form>
      </section>

      <section className="admin-card" style={{ display: "grid", gap: 14 }}>
        <div className="admin-card-head" style={{ marginBottom: 0 }}>
          <h2>Data Pelanggan Terhubung</h2>
        </div>
        {linkedClient ? (
          <p>
            Terhubung ke{" "}
            <Link
              href={`/admin/clients/${linkedClient.id}`}
              className="admin-link"
            >
              {linkedClient.name}
            </Link>
            {linkedClient.company_name ? ` (${linkedClient.company_name})` : ""}.
          </p>
        ) : (
          <p>Belum terhubung ke record pelanggan di tabel clients.</p>
        )}

        <div className="admin-form">
          <div className="admin-field">
            <label htmlFor="inq-link-client">Pilih pelanggan yang ada</label>
            <CustomSelect
              id="inq-link-client"
              value={selectedClientId}
              onChange={(val) => setSelectedClientId(val)}
              placeholder="-- Pilih pelanggan --"
              ariaLabel="Pilih pelanggan yang ada"
              options={[
                { value: "", label: "-- Pilih pelanggan --" },
                ...clients.map((c) => ({
                  value: c.id,
                  label: c.name,
                  hint: c.company_name || undefined,
                })),
              ]}
            />
          </div>

          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            disabled={linking || !selectedClientId}
            onClick={linkExistingClient}
            style={{ width: "100%" }}
          >
            <Link2 size={16} aria-hidden="true" />
            <span>Hubungkan Pelanggan</span>
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--accent"
            disabled={linking}
            onClick={createAndLinkClient}
            style={{ width: "100%" }}
          >
            <UserPlus size={16} aria-hidden="true" />
            <span>Buat Pelanggan Baru</span>
          </button>
        </div>

        <hr className="admin-divider" />
        <Link
          href={`/admin/quotations/new?inquiryId=${inquiry.id}`}
          className="admin-btn admin-btn--primary"
          style={{ width: "100%" }}
        >
          <FilePlus2 size={16} aria-hidden="true" />
          <span>Buat Quotation dari Inquiry Ini</span>
        </Link>
      </section>
    </div>
  );
}
