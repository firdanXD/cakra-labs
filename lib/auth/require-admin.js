import "server-only";

import { isSupabasePublicConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthError, verifyAdminAccess } from "@/lib/auth/verify-admin";

export { AuthError };

async function loadAdminAccess(requiredRole = null) {
  const supabase = await createSupabaseServerClient();

  const { user, profile } = await verifyAdminAccess({
    requiredRole,
    getUser: async () => {
      const { data, error } = await supabase.auth.getUser();
      return { user: data?.user || null, error };
    },
    getAdminProfile: async (userId) => {
      const { data, error } = await supabase
        .from("admin_profiles")
        .select("id, full_name, email, role, is_active")
        .eq("id", userId)
        .maybeSingle();
      return { profile: data || null, error };
    },
  });

  return { supabase, user, profile };
}

/**
 * Returns the authenticated and active admin profile, or null.
 */
export async function getCurrentAdmin() {
  if (!isSupabasePublicConfigured()) return null;

  try {
    const { user, profile } = await loadAdminAccess();
    return { user, profile };
  } catch {
    return null;
  }
}

/**
 * Requires an active authenticated admin. Throws AuthError (401/403/503).
 */
export async function requireAdmin() {
  if (!isSupabasePublicConfigured()) {
    throw new AuthError(
      "Supabase belum dikonfigurasi.",
      503,
      "SERVICE_UNAVAILABLE",
    );
  }

  return loadAdminAccess();
}

/**
 * Requires an active authenticated owner admin. Throws AuthError (401/403/503).
 */
export async function requireOwner() {
  if (!isSupabasePublicConfigured()) {
    throw new AuthError(
      "Supabase belum dikonfigurasi.",
      503,
      "SERVICE_UNAVAILABLE",
    );
  }

  return loadAdminAccess("owner");
}
