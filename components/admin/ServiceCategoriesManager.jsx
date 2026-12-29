"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Save,
  X,
} from "lucide-react";
import ConfirmDialog from "@/components/admin/ui/ConfirmDialog";
import EmptyState from "@/components/admin/ui/EmptyState";
import ToastBanner from "@/components/admin/ui/ToastBanner";
import { formatIdr } from "@/lib/billing/format";

function buildEditState(category) {
  return {
    name: category.name || "",
    description: category.description || "",
    startingPriceIdr:
      category.starting_price_idr === null ||
      category.starting_price_idr === undefined
        ? ""
        : String(category.starting_price_idr),
    priceRangeLabel: category.price_range_label || "",
    estimatedDuration: category.estimated_duration || "",
    isActive: Boolean(category.is_active),
    priceConfirmed: Boolean(category.price_confirmed),
  };
}

function validateEditForm(form) {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2) {
    errors.name = "Nama layanan minimal 2 karakter.";
  } else if (name.length > 120) {
    errors.name = "Nama layanan maksimal 120 karakter.";
  }

  if (form.description.trim().length > 500) {
    errors.description = "Deskripsi maksimal 500 karakter.";
  }

  const priceRaw = form.startingPriceIdr.trim();
  let parsedPrice = null;
  if (priceRaw !== "") {
    if (!/^\d+$/.test(priceRaw)) {
      errors.startingPriceIdr =
        "Harga awal harus berupa bilangan bulat Rupiah tanpa titik/koma atau tanda minus.";
    } else {
      const numeric = Number(priceRaw);
      if (!Number.isSafeInteger(numeric) || numeric < 0 || numeric > 1_000_000_000_000) {
        errors.startingPriceIdr = "Nominal harga awal berada di luar batas yang diizinkan.";
      } else {
        parsedPrice = numeric;
      }
    }
  }

  const label = form.priceRangeLabel.trim();
  if (label.length > 150) {
    errors.priceRangeLabel = "Label rentang harga maksimal 150 karakter.";
  }

  if (form.estimatedDuration.trim().length > 100) {
    errors.estimatedDuration = "Estimasi durasi maksimal 100 karakter.";
  }

  if (form.priceConfirmed) {
    if (/menunggu konfirmasi/i.test(label)) {
      errors.priceRangeLabel =
        "Hapus teks placeholder 'menunggu konfirmasi' sebelum mengonfirmasi harga.";
    } else if (parsedPrice === null && !label) {
      errors.priceRangeLabel =
        "Isi harga awal (IDR) atau label rentang harga sebelum menandai harga sebagai terkonfirmasi.";
    }
  }

  return { errors, parsedPrice };
}

export default function ServiceCategoriesManager({ categories = [] }) {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceRangeLabel, setPriceRangeLabel] = useState("");
  const [startingPriceIdr, setStartingPriceIdr] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [editApiError, setEditApiError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (!editing || confirmOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape" && !savingEdit) {
        setEditing(null);
        setEditForm(null);
        setEditErrors({});
        setEditApiError("");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing, confirmOpen, savingEdit]);

  function openEditModal(category) {
    setFeedback(null);
    setEditErrors({});
    setEditApiError("");
    setConfirmOpen(false);
    setEditing(category);
    setEditForm(buildEditState(category));
  }

  function closeEditModal() {
    if (savingEdit) return;
    setConfirmOpen(false);
    setEditing(null);
    setEditForm(null);
    setEditErrors({});
    setEditApiError("");
  }

  function updateEditField(field, value) {
    setEditForm((prev) => ({ ...prev, [field]: value }));
    if (editErrors[field]) {
      setEditErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (editApiError) setEditApiError("");
  }

  function handleRequestEditConfirm(event) {
    event.preventDefault();
    if (!editForm) return;
    const { errors } = validateEditForm(editForm);
    setEditErrors(errors);
    setEditApiError("");
    if (Object.keys(errors).length > 0) return;
    setConfirmOpen(true);
  }

  async function handleConfirmEditSave() {
    if (!editing || !editForm) return;
    const { errors, parsedPrice } = validateEditForm(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      setConfirmOpen(false);
      return;
    }

    setSavingEdit(true);
    setEditApiError("");

    try {
      const response = await fetch(
        `/api/admin/service-categories/${editing.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editForm.name.trim(),
            description: editForm.description.trim() || null,
            startingPriceIdr: parsedPrice,
            priceRangeLabel: editForm.priceRangeLabel.trim() || null,
            estimatedDuration: editForm.estimatedDuration.trim() || null,
            isActive: Boolean(editForm.isActive),
            priceConfirmed: Boolean(editForm.priceConfirmed),
          }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        const nextErrors = {};
        if (Array.isArray(payload?.error?.details)) {
          for (const item of payload.error.details) {
            if (item.field) nextErrors[item.field] = item.message;
          }
        }
        setEditErrors(nextErrors);
        setEditApiError(
          payload?.error?.message || "Gagal memperbarui kategori layanan.",
        );
        setConfirmOpen(false);
        return;
      }

      const updatedName = payload.data?.category?.name || editForm.name.trim();
      setConfirmOpen(false);
      setEditing(null);
      setEditForm(null);
      setEditErrors({});
      setEditApiError("");
      setFeedback({
        tone: "success",
        text: `Kategori "${updatedName}" berhasil diperbarui.`,
      });
      router.refresh();
    } catch {
      setEditApiError("Gagal terhubung ke server.");
      setConfirmOpen(false);
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleCategory(category) {
    setFeedback(null);
    setTogglingId(category.id);
    try {
      const response = await fetch(
        `/api/admin/service-categories/${category.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !category.is_active }),
        },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal memperbarui status kategori.",
        });
        return;
      }
      setFeedback({
        tone: "success",
        text: `Kategori "${category.name}" berhasil ${
          !category.is_active ? "diaktifkan" : "dinonaktifkan"
        }.`,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/admin/service-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name,
          description,
          startingPriceIdr: startingPriceIdr === "" ? null : startingPriceIdr,
          priceRangeLabel,
          priceConfirmed: false,
          isActive: true,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setFeedback({
          tone: "error",
          text: payload?.error?.message || "Gagal menambahkan kategori.",
        });
        return;
      }

      setSlug("");
      setName("");
      setDescription("");
      setPriceRangeLabel("");
      setStartingPriceIdr("");
      setFeedback({
        tone: "success",
        text: "Kategori layanan baru berhasil ditambahkan.",
      });
      router.refresh();
    } catch {
      setFeedback({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  const editPricePreview = (() => {
    if (!editForm) return "";
    const raw = editForm.startingPriceIdr.trim();
    if (raw === "") return "Kosong (tanpa harga awal)";
    if (!/^\d+$/.test(raw)) return "Format harus angka bulat Rupiah";
    return formatIdr(Number(raw));
  })();

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      )}

      {categories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Belum ada kategori layanan"
          description="Jalankan seed migration 002_seed_defaults.sql atau tambah kategori melalui formulir di bawah."
        />
      ) : (
        <>
          <div className="admin-table-wrap admin-table-desktop">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Layanan</th>
                  <th className="is-num">Harga Awal (IDR)</th>
                  <th>Label Rentang</th>
                  <th>Estimasi</th>
                  <th>Status</th>
                  <th className="is-actions">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>
                      <strong>{cat.name}</strong>
                      <div className="admin-muted admin-mono">{cat.slug}</div>
                    </td>
                    <td className="admin-mono is-num">
                      {cat.starting_price_idr !== null
                        ? formatIdr(cat.starting_price_idr)
                        : "-"}
                    </td>
                    <td>
                      <div>{cat.price_range_label || "-"}</div>
                      {cat.price_confirmed ? (
                        <span
                          className="admin-badge admin-badge--success"
                          style={{ marginTop: 4 }}
                        >
                          <CheckCircle2 size={12} aria-hidden="true" />
                          <span>Terkonfirmasi</span>
                        </span>
                      ) : (
                        <span
                          className="admin-badge admin-badge--warning"
                          style={{ marginTop: 4 }}
                        >
                          <AlertTriangle size={12} aria-hidden="true" />
                          <span>Belum dikonfirmasi</span>
                        </span>
                      )}
                    </td>
                    <td className="admin-muted">
                      {cat.estimated_duration || "-"}
                    </td>
                    <td>
                      <span
                        className={
                          "admin-badge " +
                          (cat.is_active
                            ? "admin-badge--success"
                            : "admin-badge--neutral")
                        }
                      >
                        <CheckCircle2 size={12} aria-hidden="true" />
                        <span>{cat.is_active ? "Aktif" : "Nonaktif"}</span>
                      </span>
                    </td>
                    <td className="is-actions">
                      <div
                        style={{
                          display: "inline-flex",
                          flexWrap: "wrap",
                          justifyContent: "flex-end",
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          onClick={() => openEditModal(cat)}
                        >
                          <Pencil size={13} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={togglingId === cat.id}
                          onClick={() => toggleCategory(cat)}
                        >
                          {togglingId === cat.id
                            ? "Memproses..."
                            : cat.is_active
                              ? "Nonaktifkan"
                              : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-mobile-cards">
            {categories.map((cat) => (
              <article key={cat.id} className="admin-row-card">
                <div className="admin-row-card-head">
                  <div className="admin-row-card-title">
                    <strong>{cat.name}</strong>
                    <span className="admin-muted admin-mono">{cat.slug}</span>
                  </div>
                  <span
                    className={
                      "admin-badge " +
                      (cat.is_active
                        ? "admin-badge--success"
                        : "admin-badge--neutral")
                    }
                  >
                    {cat.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <div className="admin-row-card-grid">
                  <div className="admin-row-card-kv">
                    <span>Harga Awal</span>
                    <strong className="admin-mono">
                      {cat.starting_price_idr !== null
                        ? formatIdr(cat.starting_price_idr)
                        : "-"}
                    </strong>
                  </div>
                  <div className="admin-row-card-kv">
                    <span>Estimasi</span>
                    <strong>{cat.estimated_duration || "-"}</strong>
                  </div>
                  <div className="admin-row-card-kv">
                    <span>Rentang</span>
                    <strong>{cat.price_range_label || "-"}</strong>
                  </div>
                </div>
                <div className="admin-row-card-foot">
                  {!cat.price_confirmed ? (
                    <span className="admin-badge admin-badge--warning">
                      <AlertTriangle size={12} aria-hidden="true" />
                      <span>Belum dikonfirmasi</span>
                    </span>
                  ) : (
                    <span className="admin-badge admin-badge--success">
                      Terkonfirmasi
                    </span>
                  )}
                  <div style={{ display: "inline-flex", gap: 6 }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn--secondary admin-btn--sm"
                      onClick={() => openEditModal(cat)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--secondary admin-btn--sm"
                      disabled={togglingId === cat.id}
                      onClick={() => toggleCategory(cat)}
                    >
                      {togglingId === cat.id
                        ? "Memproses..."
                        : cat.is_active
                          ? "Nonaktifkan"
                          : "Aktifkan"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <hr className="admin-divider" />

      <form className="admin-form" onSubmit={handleCreate}>
        <h3>Tambah Kategori Layanan</h3>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="cat-name">
              Nama layanan
              <span className="admin-req" aria-hidden="true">*</span>
            </label>
            <input
              id="cat-name"
              type="text"
              className="admin-input"
              required
              placeholder="Contoh: Mobile App Development"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="cat-slug">
              Slug unik
              <span className="admin-req" aria-hidden="true">*</span>
            </label>
            <input
              id="cat-slug"
              type="text"
              className="admin-input admin-mono"
              required
              placeholder="mobile-app-development"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
        </div>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="cat-price">Harga mulai (IDR, opsional)</label>
            <input
              id="cat-price"
              type="number"
              min="0"
              className="admin-input admin-mono"
              placeholder="Kosongkan jika custom"
              value={startingPriceIdr}
              onChange={(e) => setStartingPriceIdr(e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="cat-label">Label rentang harga (opsional)</label>
            <input
              id="cat-label"
              type="text"
              className="admin-input"
              placeholder="Berdasarkan penawaran (quotation)"
              value={priceRangeLabel}
              onChange={(e) => setPriceRangeLabel(e.target.value)}
            />
          </div>
        </div>
        <div className="admin-field">
          <label htmlFor="cat-desc">Deskripsi singkat</label>
          <textarea
            id="cat-desc"
            className="admin-textarea"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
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
              <Plus size={16} aria-hidden="true" />
            )}
            <span>{saving ? "Menambahkan..." : "Tambah Kategori"}</span>
          </button>
        </div>
      </form>

      {editing && editForm && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !confirmOpen) closeEditModal();
          }}
        >
          <div
            className="admin-modal"
            style={{ width: "min(560px, 100%)" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-category-modal-title"
          >
            <div className="admin-modal-head">
              <div>
                <h2 id="edit-category-modal-title">Edit Kategori Layanan</h2>
                <div className="admin-muted admin-mono" style={{ marginTop: 2 }}>
                  {editing.slug}
                </div>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn--ghost admin-btn--icon"
                aria-label="Tutup dialog edit"
                disabled={savingEdit}
                onClick={closeEditModal}
              >
                <X size={18} />
              </button>
            </div>

            {editApiError && (
              <ToastBanner
                tone="error"
                message={editApiError}
                onClose={() => setEditApiError("")}
              />
            )}

            <form
              className="admin-form"
              noValidate
              onSubmit={handleRequestEditConfirm}
            >
              <div className="admin-field">
                <label htmlFor="edit-cat-name">
                  Nama layanan
                  <span className="admin-req" aria-hidden="true">*</span>
                </label>
                <input
                  id="edit-cat-name"
                  type="text"
                  className="admin-input"
                  required
                  value={editForm.name}
                  onChange={(e) => updateEditField("name", e.target.value)}
                />
                {editErrors.name && (
                  <span className="admin-field-error">{editErrors.name}</span>
                )}
              </div>

              <div className="admin-field">
                <label htmlFor="edit-cat-desc">Deskripsi</label>
                <textarea
                  id="edit-cat-desc"
                  className="admin-textarea"
                  rows={2}
                  value={editForm.description}
                  onChange={(e) =>
                    updateEditField("description", e.target.value)
                  }
                />
                {editErrors.description && (
                  <span className="admin-field-error">
                    {editErrors.description}
                  </span>
                )}
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label htmlFor="edit-cat-price">Harga awal (IDR)</label>
                  <input
                    id="edit-cat-price"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    className="admin-input admin-mono"
                    placeholder="Kosongkan jika custom"
                    value={editForm.startingPriceIdr}
                    onChange={(e) =>
                      updateEditField("startingPriceIdr", e.target.value)
                    }
                  />
                  <span className="admin-muted" style={{ fontSize: 12 }}>
                    Format: {editPricePreview}
                  </span>
                  {editErrors.startingPriceIdr && (
                    <span className="admin-field-error">
                      {editErrors.startingPriceIdr}
                    </span>
                  )}
                </div>

                <div className="admin-field">
                  <label htmlFor="edit-cat-duration">Estimasi durasi</label>
                  <input
                    id="edit-cat-duration"
                    type="text"
                    className="admin-input"
                    placeholder="Contoh: 2-3 minggu"
                    value={editForm.estimatedDuration}
                    onChange={(e) =>
                      updateEditField("estimatedDuration", e.target.value)
                    }
                  />
                  {editErrors.estimatedDuration && (
                    <span className="admin-field-error">
                      {editErrors.estimatedDuration}
                    </span>
                  )}
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="edit-cat-label">Label rentang harga</label>
                <input
                  id="edit-cat-label"
                  type="text"
                  className="admin-input"
                  placeholder="Contoh: Mulai Rp3.500.000 - Rp7.500.000"
                  value={editForm.priceRangeLabel}
                  onChange={(e) =>
                    updateEditField("priceRangeLabel", e.target.value)
                  }
                />
                {editErrors.priceRangeLabel && (
                  <span className="admin-field-error">
                    {editErrors.priceRangeLabel}
                  </span>
                )}
              </div>

              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) =>
                    updateEditField("isActive", e.target.checked)
                  }
                />
                <span>Kategori aktif (tampil pada pilihan /request-quote)</span>
              </label>

              <div style={{ display: "grid", gap: 4 }}>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={editForm.priceConfirmed}
                    onChange={(e) =>
                      updateEditField("priceConfirmed", e.target.checked)
                    }
                  />
                  <span>Harga sudah dikonfirmasi (`price_confirmed`)</span>
                </label>
                <span className="admin-muted" style={{ fontSize: 12 }}>
                  Jika belum dikonfirmasi, halaman /request-quote otomatis
                  menampilkan teks netral tanpa angka draft atau placeholder
                  internal.
                </span>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary"
                  disabled={savingEdit}
                  onClick={closeEditModal}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={savingEdit}
                >
                  <Save size={15} aria-hidden="true" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen && Boolean(editing && editForm)}
        title="Simpan perubahan kategori?"
        description={
          editing && editForm
            ? `Perubahan pada kategori "${editForm.name.trim()}" (${editing.slug}) akan langsung diterapkan ke database. Status aktif: ${
                editForm.isActive ? "Aktif" : "Nonaktif"
              }, status harga: ${
                editForm.priceConfirmed
                  ? "Terkonfirmasi"
                  : "Belum dikonfirmasi"
              }, harga awal: ${editPricePreview}.`
            : ""
        }
        confirmLabel="Ya, Simpan Perubahan"
        cancelLabel="Batal"
        busy={savingEdit}
        onConfirm={handleConfirmEditSave}
        onClose={() => {
          if (!savingEdit) setConfirmOpen(false);
        }}
      />
    </div>
  );
}
