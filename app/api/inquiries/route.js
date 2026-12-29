import { inquiryCreateSchema } from "@/lib/billing/validators";
import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonCreated, jsonError } from "@/lib/http/responses";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `inquiry-submit:${ip}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    return jsonError(
      "Terlalu banyak permintaan dalam waktu singkat. Silakan coba lagi nanti.",
      {
        status: 429,
        code: "RATE_LIMITED",
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return jsonError("Format permintaan tidak valid.", {
        status: 400,
        code: "INVALID_JSON",
      });
    }

    // Honeypot anti-spam field
    if (typeof rawBody.websiteHp === "string" && rawBody.websiteHp.trim() !== "") {
      return jsonError("Permintaan ditolak oleh validasi keamanan.", {
        status: 400,
        code: "VALIDATION_ERROR",
      });
    }

    const parsed = inquiryCreateSchema.parse(rawBody);

    if (!isSupabaseConfigured()) {
      return jsonError(
        "Sistem penyimpanan belum terhubung ke database. Silakan hubungi kami via WhatsApp atau lengkapi konfigurasi Supabase.",
        { status: 503, code: "SUPABASE_NOT_CONFIGURED" },
      );
    }

    const admin = getSupabaseAdminClient();

    let canonicalServiceCategoryId = null;
    let canonicalServiceType = parsed.serviceType;

    if (parsed.serviceCategoryId) {
      const { data: category, error: categoryError } = await admin
        .from("service_categories")
        .select("id, name, is_active")
        .eq("id", parsed.serviceCategoryId)
        .eq("is_active", true)
        .maybeSingle();

      if (categoryError) {
        return handleRouteError(categoryError);
      }

      if (!category) {
        return jsonError("Kategori layanan yang dipilih tidak tersedia.", {
          status: 400,
          code: "INVALID_SERVICE_CATEGORY",
        });
      }

      canonicalServiceCategoryId = category.id;
      canonicalServiceType = category.name;
    }

    const { data: inquiryNumber, error: seqError } = await admin.rpc(
      "next_document_number",
      { p_doc_type: "inquiry" },
    );

    if (seqError || !inquiryNumber) {
      return handleRouteError(
        seqError || new Error("Failed to generate inquiry number."),
      );
    }

    const { data: created, error: insertError } = await admin
      .from("project_inquiries")
      .insert({
        inquiry_number: inquiryNumber,
        service_category_id: canonicalServiceCategoryId,
        full_name: parsed.fullName,
        email: parsed.email,
        whatsapp: parsed.whatsapp,
        company_name: parsed.companyName,
        service_type: canonicalServiceType,
        project_description: parsed.projectDescription,
        required_features: parsed.requiredFeatures,
        reference_url: parsed.referenceUrl,
        estimated_budget: parsed.estimatedBudget,
        target_completion: parsed.targetCompletion,
        additional_notes: parsed.additionalNotes,
        status: "new",
        source: "website",
      })
      .select(
        "id, inquiry_number, full_name, email, service_type, status, created_at",
      )
      .single();

    if (insertError) {
      return handleRouteError(insertError);
    }

    return jsonCreated({
      inquiry: {
        id: created.id,
        inquiryNumber: created.inquiry_number,
        fullName: created.full_name,
        email: created.email,
        serviceType: created.service_type,
        status: created.status,
        createdAt: created.created_at,
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
