import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { clientSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonOk } from "@/lib/http/responses";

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
    const hasCompany = searchParams.get("hasCompany") || "all";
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
      .from("clients")
      .select(
        "id, name, company_name, email, phone, address, tax_id, notes, created_at, updated_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (q) {
      query = query.or(
        `name.ilike.%${q}%,company_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`,
      );
    }

    if (hasCompany === "yes") {
      query = query.not("company_name", "is", null).neq("company_name", "");
    } else if (hasCompany === "no") {
      query = query.or("company_name.is.null,company_name.eq.");
    }

    const { data, error, count } = await query;
    if (error) return handleRouteError(error);

    return jsonOk({
      clients: data || [],
      total: count ?? (data?.length || 0),
      page,
      limit,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request) {
  try {
    const { supabase, user } = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = clientSchema.parse(body);

    const { data, error } = await supabase
      .from("clients")
      .insert({
        name: parsed.name,
        company_name: parsed.companyName,
        email: parsed.email,
        phone: parsed.phone,
        address: parsed.address,
        tax_id: parsed.taxId,
        notes: parsed.notes,
        created_by: user.id,
      })
      .select(
        "id, name, company_name, email, phone, address, tax_id, notes, created_at, updated_at",
      )
      .single();

    if (error) return handleRouteError(error);

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "client.created",
      entityType: "client",
      entityId: data.id,
      metadata: { name: data.name, companyName: data.company_name },
      ipAddress: getClientIp(request),
    });

    return jsonCreated({ client: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
