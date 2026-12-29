import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getCurrentAdmin } from "@/lib/auth/require-admin";
import { isSupabasePublicConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({ children }) {
  if (!isSupabasePublicConfigured()) {
    redirect("/admin/login?reason=unconfigured");
  }

  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login?reason=unauthorized");
  }

  let navCounts = {
    inquiries: 0,
    quotations: 0,
    invoices: 0,
  };
  let notifications = [];

  try {
    const supabase = await createSupabaseServerClient();
    const [inquiriesRes, quotationsRes, invoicesRes, notificationsRes] =
      await Promise.all([
        supabase
          .from("project_inquiries")
          .select("id", { count: "exact", head: true })
          .eq("status", "new"),
        supabase
          .from("quotations")
          .select("id", { count: "exact", head: true })
          .in("status", ["sent", "viewed"]),
        supabase
          .from("invoices")
          .select("id", { count: "exact", head: true })
          .in("status", ["sent", "unpaid", "pending", "partially_paid", "overdue"]),
        supabase
          .from("admin_notifications")
          .select("id, type, title, message, entity_id, created_at")
          .eq("is_read", false)
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

    navCounts = {
      inquiries: inquiriesRes.count ?? 0,
      quotations: quotationsRes.count ?? 0,
      invoices: invoicesRes.count ?? 0,
    };
    notifications = notificationsRes.data || [];
  } catch {
    // Keep shell navigable even if optional badge/notification metadata fails.
  }

  return (
    <AdminShell
      admin={admin}
      navCounts={navCounts}
      notifications={notifications}
    >
      {children}
    </AdminShell>
  );
}
