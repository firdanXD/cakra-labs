import { requireAdmin } from "@/lib/auth/require-admin";
import { generateInvoicePdf } from "@/lib/billing/invoice-pdf";
import { uuidSchema } from "@/lib/billing/validators";
import { handleRouteError, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const invoiceId = uuidSchema.parse(id);

    const { data: invoice, error } = await supabase
      .from("invoices")
      .select("*")
      .eq("id", invoiceId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!invoice) {
      return jsonError("Invoice tidak ditemukan.", { status: 404, code: "NOT_FOUND" });
    }

    const [itemsRes, clientRes, quoteRes, paymentsRes, settingsRes] =
      await Promise.all([
        supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId).order("sort_order", { ascending: true }),
        supabase.from("clients").select("name, company_name, email, phone, address").eq("id", invoice.client_id).maybeSingle(),
        invoice.quotation_id
          ? supabase.from("quotations").select("quotation_number").eq("id", invoice.quotation_id).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from("payment_transactions").select("order_id, payment_type, gross_amount_idr, transaction_status, settlement_time, created_at").eq("invoice_id", invoiceId).order("created_at", { ascending: false }),
        supabase.from("business_settings").select("*").eq("id", "default").maybeSingle(),
      ]);

    const pdfBytes = await generateInvoicePdf({
      invoice,
      items: itemsRes.data || [],
      client: clientRes.data || {},
      quotationNumber: quoteRes.data?.quotation_number || null,
      payments: paymentsRes.data || [],
      businessSettings: settingsRes.data || null,
    });

    const filename = `${invoice.invoice_number || "invoice"}.pdf`.replace(/[^A-Za-z0-9._-]/g, "_");
    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
