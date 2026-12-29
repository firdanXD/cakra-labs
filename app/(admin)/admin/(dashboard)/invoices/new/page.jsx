import InvoiceCreator from "@/components/admin/InvoiceCreator";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import { requireAdmin } from "@/lib/auth/require-admin";
import { uuidSchema } from "@/lib/billing/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Buat Invoice",
};

export default async function AdminNewInvoicePage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const parsedQId = uuidSchema.safeParse(String(params?.quotationId || ""));

  const [quotationsRes, invoicesRes, settingsRes] = await Promise.all([
    supabase
      .from("quotations")
      .select("id, quotation_number, project_name, total_idr, status, payment_scheme, dp_percentage, payment_terms")
      .in("status", ["approved", "converted"])
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("invoices")
      .select("id, quotation_id, invoice_type, total_idr, status")
      .not("quotation_id", "is", null),
    supabase.from("business_settings").select("*").eq("id", "default").maybeSingle(),
  ]);

  const byQuotation = {};
  for (const inv of invoicesRes.data || []) {
    if (!byQuotation[inv.quotation_id]) byQuotation[inv.quotation_id] = [];
    byQuotation[inv.quotation_id].push(inv);
  }

  return (
    <>
      <AdminPageHeader
        backHref="/admin/invoices"
        backLabel="Kembali ke Invoices"
        title="Buat Invoice Baru"
        description="Terbitkan invoice Full Payment, DP, atau Termin dari quotation yang telah disetujui. Total tagihan tidak dapat melebihi nilai quotation."
      />

      <div className="admin-form-shell">
        <InvoiceCreator
          quotations={quotationsRes.data || []}
          initialQuotationId={parsedQId.success ? parsedQId.data : ""}
          existingInvoicesByQuotation={byQuotation}
          businessSettings={settingsRes.data || null}
        />
      </div>
    </>
  );
}
