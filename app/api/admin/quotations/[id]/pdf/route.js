import { requireAdmin } from "@/lib/auth/require-admin";
import { generateQuotationPdf } from "@/lib/billing/quotation-pdf";
import { uuidSchema } from "@/lib/billing/validators";
import { handleRouteError, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const quotationId = uuidSchema.parse(id);

    const { data: quotation, error } = await supabase
      .from("quotations")
      .select("*")
      .eq("id", quotationId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!quotation) {
      return jsonError("Quotation tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const [itemsRes, clientRes, settingsRes] = await Promise.all([
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("clients")
        .select("name, company_name, email, phone, address")
        .eq("id", quotation.client_id)
        .maybeSingle(),
      supabase
        .from("business_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
    ]);

    const pdfBytes = await generateQuotationPdf({
      quotation,
      items: itemsRes.data || [],
      client: clientRes.data || {},
      businessSettings: settingsRes.data || null,
    });

    const filename = `${quotation.quotation_number || "quotation"}.pdf`.replace(
      /[^A-Za-z0-9._-]/g,
      "_",
    );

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
