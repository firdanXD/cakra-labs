import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { serviceCategoryCreateSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonError } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { supabase, user } = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = serviceCategoryCreateSchema.parse(body);

    const { data, error } = await supabase
      .from("service_categories")
      .insert({
        slug: parsed.slug,
        name: parsed.name,
        description: parsed.description,
        starting_price_idr: parsed.startingPriceIdr ?? null,
        price_range_label: parsed.priceRangeLabel,
        price_confirmed: parsed.priceConfirmed,
        estimated_duration: parsed.estimatedDuration,
        is_active: parsed.isActive,
        sort_order: parsed.sortOrder,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return jsonError("Slug kategori layanan sudah digunakan.", {
          status: 409,
          code: "DUPLICATE_SLUG",
        });
      }
      return handleRouteError(error);
    }

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "service_category.created",
      entityType: "service_category",
      entityId: data.id,
      metadata: { slug: data.slug, name: data.name },
      ipAddress: getClientIp(request),
    });

    return jsonCreated({ category: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
