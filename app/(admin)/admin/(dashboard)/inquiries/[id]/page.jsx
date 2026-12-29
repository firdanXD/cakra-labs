import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, ExternalLink, FileSpreadsheet, MessageCircle } from "lucide-react";
import InquiryDetailActions from "@/components/admin/InquiryDetailActions";
import StatusBadge from "@/components/admin/StatusBadge";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import EmptyState from "@/components/admin/ui/EmptyState";
import { createWhatsappUrl } from "@/components/whatsapp";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  INQUIRY_STATUS_META,
  QUOTATION_STATUS_META,
  formatDateTimeId,
  formatEventMeta,
  formatIdr,
} from "@/lib/billing/format";
import { uuidSchema } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Inquiry",
};

export default async function AdminInquiryDetailPage({ params }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const { data: inquiry } = await supabase
    .from("project_inquiries")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!inquiry) notFound();

  const [clientsRes, linkedClientRes, quotationsRes, logsRes] =
    await Promise.all([
      supabase
        .from("clients")
        .select("id, name, company_name")
        .order("name", { ascending: true })
        .limit(200),
      inquiry.client_id
        ? supabase
            .from("clients")
            .select("id, name, company_name, email, phone")
            .eq("id", inquiry.client_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("quotations")
        .select("id, quotation_number, project_name, total_idr, status, created_at")
        .eq("inquiry_id", inquiry.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("id, actor_email, action, metadata, created_at")
        .eq("entity_type", "project_inquiry")
        .eq("entity_id", inquiry.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const quotations = quotationsRes.data || [];
  const logs = logsRes.data || [];
  const cleanPhone = String(inquiry.whatsapp || "").replace(/\D/g, "");
  const waHref = cleanPhone
    ? `https://wa.me/${cleanPhone.startsWith("0") ? `62${cleanPhone.slice(1)}` : cleanPhone}?text=${encodeURIComponent(`Halo ${inquiry.full_name}, terima kasih telah mengirim permintaan penawaran ${inquiry.inquiry_number} di Cakra Labs.`)}`
    : createWhatsappUrl(
        `Tindak lanjut inquiry ${inquiry.inquiry_number} - ${inquiry.full_name}`,
      );

  return (
    <>
      <AdminPageHeader
        backHref="/admin/inquiries"
        backLabel="Kembali ke Inquiries"
        title={inquiry.inquiry_number}
        monoTitle
        description={`Masuk pada ${formatDateTimeId(inquiry.created_at)} · ${inquiry.service_type}`}
        meta={<StatusBadge status={inquiry.status} map={INQUIRY_STATUS_META} />}
        actions={
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn admin-btn--secondary"
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>Hubungi via WhatsApp</span>
          </a>
        }
      />

      <div className="admin-detail-grid">
        <div className="admin-detail-main">
          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Informasi Permintaan</h2>
            </div>
            <dl className="admin-dl">
              <dt>Nama lengkap</dt>
              <dd><strong>{inquiry.full_name}</strong></dd>
              <dt>Email</dt>
              <dd>{inquiry.email}</dd>
              <dt>WhatsApp</dt>
              <dd className="admin-mono">{inquiry.whatsapp}</dd>
              <dt>Perusahaan / bisnis</dt>
              <dd>{inquiry.company_name || "-"}</dd>
              <dt>Jenis layanan</dt>
              <dd>{inquiry.service_type}</dd>
              <dt>Estimasi budget</dt>
              <dd>{inquiry.estimated_budget || "-"}</dd>
              <dt>Target penyelesaian</dt>
              <dd>{inquiry.target_completion || "-"}</dd>
              <dt>Referensi</dt>
              <dd>
                {inquiry.reference_url ? (
                  <a
                    href={inquiry.reference_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-link"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    <span>{inquiry.reference_url}</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : "-"}
              </dd>
              <dt>Deskripsi proyek</dt>
              <dd style={{ whiteSpace: "pre-wrap" }}>{inquiry.project_description}</dd>
              <dt>Fitur dibutuhkan</dt>
              <dd style={{ whiteSpace: "pre-wrap" }}>{inquiry.required_features || "-"}</dd>
              <dt>Catatan tambahan</dt>
              <dd style={{ whiteSpace: "pre-wrap" }}>{inquiry.additional_notes || "-"}</dd>
            </dl>
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Quotation Terkait ({quotations.length})</h2>
            </div>
            {quotations.length === 0 ? (
              <EmptyState
                icon={FileSpreadsheet}
                title="Belum ada quotation"
                description="Gunakan tombol Buat Quotation dari Inquiry Ini untuk mulai menyusun penawaran."
              />
            ) : (
              <>
                <div className="admin-table-wrap admin-table-desktop">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nomor</th>
                        <th>Proyek</th>
                        <th className="is-num">Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quotations.map((q) => (
                        <tr key={q.id}>
                          <td className="admin-mono">
                            <Link href={`/admin/quotations/${q.id}`} className="admin-link">
                              {q.quotation_number}
                            </Link>
                          </td>
                          <td>{q.project_name}</td>
                          <td className="admin-mono is-num">{formatIdr(q.total_idr)}</td>
                          <td><StatusBadge status={q.status} map={QUOTATION_STATUS_META} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-mobile-cards">
                  {quotations.map((q) => (
                    <article key={q.id} className="admin-row-card">
                      <div className="admin-row-card-head">
                        <Link href={`/admin/quotations/${q.id}`} className="admin-link admin-mono">
                          {q.quotation_number}
                        </Link>
                        <StatusBadge status={q.status} map={QUOTATION_STATUS_META} />
                      </div>
                      <div>{q.project_name}</div>
                      <strong className="admin-mono">{formatIdr(q.total_idr)}</strong>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Riwayat Perubahan &amp; Audit</h2>
            </div>
            {logs.length === 0 ? (
              <EmptyState icon={Activity} title="Belum ada perubahan tercatat" />
            ) : (
              <ul className="admin-feed-list">
                {logs.map((log) => {
                  const meta = formatEventMeta(log.action);
                  return (
                    <li key={log.id} className="admin-feed-item">
                      <span
                        className={`admin-feed-icon admin-feed-icon--${meta.tone}`}
                        aria-hidden="true"
                      >
                        <Activity size={13} />
                      </span>
                      <div className="admin-feed-body">
                        <strong>{meta.label}</strong>
                        {log.metadata?.previousStatus && log.metadata?.newStatus && (
                          <span style={{ color: "var(--a-text-2)" }}>
                            Status: {log.metadata.previousStatus} → {log.metadata.newStatus}
                          </span>
                        )}
                        <span>
                          {log.actor_email || "system"} · {formatDateTimeId(log.created_at)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="admin-detail-side">
          <InquiryDetailActions
            inquiry={inquiry}
            clients={clientsRes.data || []}
            linkedClient={linkedClientRes.data || null}
          />
        </div>
      </div>
    </>
  );
}
