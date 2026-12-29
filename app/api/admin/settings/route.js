import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { businessSettingsSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { supabase } = await requireAdmin();

    const [settingsRes, categoriesRes] = await Promise.all([
      supabase
        .from("business_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("service_categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ]);

    if (settingsRes.error) return handleRouteError(settingsRes.error);
    if (categoriesRes.error) return handleRouteError(categoriesRes.error);

    return jsonOk({
      settings: settingsRes.data || null,
      serviceCategories: categoriesRes.data || [],
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request) {
  try {
    const { supabase, user } = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = businessSettingsSchema.parse(body);

    const { data, error } = await supabase
      .from("business_settings")
      .upsert(
        {
          id: "default",
          company_name: parsed.companyName,
          company_tagline: parsed.companyTagline,
          company_email: parsed.companyEmail,
          company_whatsapp: parsed.companyWhatsapp,
          company_address: parsed.companyAddress,
          tax_id: parsed.taxId,
          default_tax_enabled: parsed.defaultTaxEnabled,
          default_tax_rate: parsed.defaultTaxRate,
          default_dp_percentage: parsed.defaultDpPercentage,
          default_quotation_validity_days: parsed.defaultQuotationValidityDays,
          default_quotation_terms: parsed.defaultQuotationTerms,
          default_invoice_terms: parsed.defaultInvoiceTerms,
          payment_instructions: parsed.paymentInstructions,
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (error) return handleRouteError(error);

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "business_settings.updated",
      entityType: "business_settings",
      entityId: null,
      metadata: {
        companyName: data.company_name,
        defaultTaxEnabled: data.default_tax_enabled,
        defaultDpPercentage: data.default_dp_percentage,
      },
      ipAddress: getClientIp(request),
    });

    return jsonOk({ settings: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
