import Link from "next/link";
import { Info } from "lucide-react";
import QuotationEditor from "@/components/admin/QuotationEditor";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import { requireAdmin } from "@/lib/auth/require-admin";
import { uuidSchema } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Buat Quotation",
};

export default async function AdminNewQuotationPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const inquiryIdRaw = String(params?.inquiryId || "");
  const parsedInquiryId = uuidSchema.safeParse(inquiryIdRaw);

  const [clientsRes, categoriesRes, settingsRes, inquiryRes] =
    await Promise.all([
      supabase
        .from("clients")
        .select("id, name, company_name, email, phone")
        .order("name", { ascending: true })
        .limit(200),
      supabase
        .from("service_categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("business_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      parsedInquiryId.success
        ? supabase
            .from("project_inquiries")
            .select(
              "id, inquiry_number, client_id, service_category_id, service_type, full_name, company_name, project_description, target_completion",
            )
            .eq("id", parsedInquiryId.data)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const inquiry = inquiryRes.data || null;

  return (
    <>
      <AdminPageHeader
        backHref="/admin/quotations"
        backLabel="Kembali ke Quotations"
        title="Buat Quotation Baru"
        description={
          <>
            Nomor quotation <code className="admin-mono">QT-YYYY-XXXX</code>{" "}
            dibuat secara atomik saat draft disimpan.
          </>
        }
      />

      {inquiry && (
        <div className="admin-alert admin-alert--info">
          <Info size={17} aria-hidden="true" />
          <div className="admin-alert-body">
            Membuat quotation dari inquiry{" "}
            <strong className="admin-mono">{inquiry.inquiry_number}</strong> —{" "}
            {inquiry.full_name}
            {inquiry.company_name ? ` (${inquiry.company_name})` : ""} ·{" "}
            {inquiry.service_type}.
            {!inquiry.client_id && (
              <>
                {" "}
                <em>
                  Tips: hubungkan inquiry ke record pelanggan terlebih dahulu di{" "}
                  <Link href={`/admin/inquiries/${inquiry.id}`} className="admin-link">
                    halaman detail inquiry
                  </Link>{" "}
                  jika pelanggan belum terdaftar.
                </em>
              </>
            )}
          </div>
        </div>
      )}

      <div className="admin-form-shell">
        <QuotationEditor
          mode="create"
          clients={clientsRes.data || []}
          categories={categoriesRes.data || []}
          businessSettings={settingsRes.data || null}
          initialInquiry={inquiry}
        />
      </div>
    </>
  );
}
