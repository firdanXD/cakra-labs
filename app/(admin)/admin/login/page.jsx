import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getCurrentAdmin } from "@/lib/auth/require-admin";
import { sanitizeAdminRedirect } from "@/lib/auth/verify-admin";
import { isSupabasePublicConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Login",
};

export default async function AdminLoginPage({ searchParams }) {
  const supabaseReady = isSupabasePublicConfigured();
  const params = await searchParams;
  const reason = String(params?.reason || "");
  const nextPath = sanitizeAdminRedirect(String(params?.next || "/admin"));

  if (supabaseReady) {
    const admin = await getCurrentAdmin();
    if (admin) {
      redirect(nextPath);
    }
  }

  return (
    <main className="admin-login-shell">
      <AdminLoginForm
        supabaseReady={supabaseReady}
        reason={reason}
        nextPath={nextPath}
      />
    </main>
  );
}
