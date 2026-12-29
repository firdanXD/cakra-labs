import { writeAuditLog } from "@/lib/audit/log";
import { adminLoginSchema } from "@/lib/billing/validators";
import { isSupabasePublicConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `admin-login:${ip}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return jsonError(
      "Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.",
      {
        status: 429,
        code: "RATE_LIMITED",
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!isSupabasePublicConfigured()) {
    return jsonError(
      "Supabase belum dikonfigurasi. Lengkapi environment variables terlebih dahulu.",
      { status: 503, code: "SUPABASE_NOT_CONFIGURED" },
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = adminLoginSchema.parse(body);

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });

    if (error || !data?.user) {
      return jsonError("Email atau kata sandi tidak valid.", {
        status: 401,
        code: "INVALID_CREDENTIALS",
      });
    }

    const { data: profile, error: profileError } = await supabase
      .from("admin_profiles")
      .select("id, full_name, email, role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active) {
      await supabase.auth.signOut();
      return jsonError(
        profile && !profile.is_active
          ? "Akun admin ini sedang dinonaktifkan."
          : "Akun ini tidak memiliki akses admin.",
        { status: 403, code: "FORBIDDEN" },
      );
    }

    await writeAuditLog({
      supabase,
      actorId: data.user.id,
      actorEmail: data.user.email,
      action: "admin.login",
      entityType: "admin_profile",
      entityId: profile.id,
      metadata: { role: profile.role },
      ipAddress: ip,
    });

    return jsonOk({
      user: {
        id: data.user.id,
        email: data.user.email,
      },
      profile,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
