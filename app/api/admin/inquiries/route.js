import { requireAdmin } from "@/lib/auth/require-admin";
import { inquiryStatuses } from "@/lib/billing/validators";
import { handleRouteError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

function sanitizeSearch(input) {
  return String(input || "")
    .replace(/[%_,()]/g, "")
    .trim()
    .slice(0, 100);
}

export async function GET(request) {
  try {
    const { supabase } = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearch(searchParams.get("q"));
    const status = searchParams.get("status") || "all";
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "50", 10) || 50),
    );
    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1,
    );
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("project_inquiries")
      .select(
        "id, inquiry_number, client_id, full_name, email, whatsapp, company_name, service_type, estimated_budget, target_completion, status, source, created_at, updated_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (q) {
      query = query.or(
        `inquiry_number.ilike.%${q}%,full_name.ilike.%${q}%,email.ilike.%${q}%,company_name.ilike.%${q}%,service_type.ilike.%${q}%`,
      );
    }

    if (status !== "all" && inquiryStatuses.includes(status)) {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query;
    if (error) return handleRouteError(error);

    return jsonOk({
      inquiries: data || [],
      total: count ?? (data?.length || 0),
      page,
      limit,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
