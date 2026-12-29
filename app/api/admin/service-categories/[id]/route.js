import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  serviceCategoryUpdateSchema,
  uuidSchema,
} from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const categoryId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = serviceCategoryUpdateSchema.parse(body);

    const updates = {};
    if (parsed.slug !== undefined) updates.slug = parsed.slug;
    if (parsed.name !== undefined) updates.name = parsed.name;
    if (parsed.description !== undefined) updates.description = parsed.description;
    if (parsed.startingPriceIdr !== undefined) {
      updates.starting_price_idr = parsed.startingPriceIdr;
    }
    if (parsed.priceRangeLabel !== undefined) {
      updates.price_range_label = parsed.priceRangeLabel;
    }
    if (parsed.priceConfirmed !== undefined) {
      updates.price_confirmed = parsed.priceConfirmed;
    }
    if (parsed.estimatedDuration !== undefined) {
      updates.estimated_duration = parsed.estimatedDuration;
    }
    if (parsed.isActive !== undefined) updates.is_active = parsed.isActive;
    if (parsed.sortOrder !== undefined) updates.sort_order = parsed.sortOrder;

    const { data, error } = await supabase
      .from("service_categories")
      .update(updates)
      .eq("id", categoryId)
      .select("*")
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return jsonError("Slug kategori layanan sudah digunakan.", {
          status: 409,
          code: "DUPLICATE_SLUG",
        });
      }
      return handleRouteError(error);
    }

    if (!data) {
      return jsonError("Kategori layanan tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "service_category.updated",
      entityType: "service_category",
      entityId: data.id,
      metadata: {
        slug: data.slug,
        name: data.name,
        isActive: data.is_active,
        priceConfirmed: data.price_confirmed,
        updatedFields: Object.keys(updates),
      },
      ipAddress: getClientIp(request),
    });

    return jsonOk({ category: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
