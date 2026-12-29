import { isSupabasePublicConfigured } from "@/lib/env";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { sanitizePublicServiceCategory } from "@/lib/services/pricing-display";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabasePublicConfigured()) {
    return jsonError(
      "Katalog layanan belum terhubung ke database. Konfigurasikan Supabase terlebih dahulu.",
      { status: 503, code: "SUPABASE_NOT_CONFIGURED" },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("service_categories")
      .select(
        "id, slug, name, description, starting_price_idr, price_range_label, price_confirmed, estimated_duration, sort_order",
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) {
      return handleRouteError(error);
    }

    const services = (data || []).map(sanitizePublicServiceCategory);
    return jsonOk({ services });
  } catch (error) {
    return handleRouteError(error);
  }
}
