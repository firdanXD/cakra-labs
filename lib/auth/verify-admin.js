/**
 * Pure admin authentication & RBAC verification helpers.
 * Kept free of "server-only" so Node unit tests can exercise all access paths directly.
 */

export class AuthError extends Error {
  constructor(message = "Unauthorized", status = 401, code = "UNAUTHORIZED") {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}

export async function verifyAdminAccess({
  getUser,
  getAdminProfile,
  requiredRole = null,
}) {
  const { user, error: userError } = await getUser();

  if (userError || !user) {
    const isExpired =
      userError?.code === "session_expired" ||
      /expired/i.test(String(userError?.message || ""));
    throw new AuthError(
      isExpired
        ? "Sesi login Anda telah berakhir. Silakan masuk kembali."
        : "Silakan login terlebih dahulu.",
      401,
      isExpired ? "SESSION_EXPIRED" : "UNAUTHORIZED",
    );
  }

  const { profile, error: profileError } = await getAdminProfile(user.id);

  if (profileError || !profile) {
    throw new AuthError(
      "Akun ini tidak memiliki akses admin.",
      403,
      "FORBIDDEN",
    );
  }

  if (!profile.is_active) {
    throw new AuthError(
      "Akun admin ini sedang dinonaktifkan.",
      403,
      "ADMIN_INACTIVE",
    );
  }

  if (requiredRole && profile.role !== requiredRole) {
    throw new AuthError(
      "Anda tidak memiliki izin untuk tindakan ini.",
      403,
      "INSUFFICIENT_ROLE",
    );
  }

  return { user, profile };
}

export function sanitizeAdminRedirect(nextPath) {
  if (typeof nextPath !== "string") return "/admin";
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/admin")) return "/admin";
  if (trimmed.startsWith("//")) return "/admin";
  if (trimmed === "/admin/login" || trimmed.startsWith("/admin/login?")) {
    return "/admin";
  }
  return trimmed;
}
