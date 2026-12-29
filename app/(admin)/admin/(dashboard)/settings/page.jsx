import BusinessSettingsForm from "@/components/admin/BusinessSettingsForm";
import ServiceCategoriesManager from "@/components/admin/ServiceCategoriesManager";
import AdminPageHeader from "@/components/admin/ui/AdminPageHeader";
import SettingsTabs from "@/components/admin/ui/SettingsTabs";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdmin();

  const [settingsRes, categoriesRes] = await Promise.all([
    supabase
      .from("business_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle(),
    supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const categories = categoriesRes.data || [];

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="Kelola identitas bisnis Cakra Labs yang digunakan pada quotation, invoice, PDF, serta katalog kategori layanan di database Supabase."
      />

      <div className="admin-form-shell">
        <SettingsTabs
          categoryCount={categories.length}
          businessContent={
            <section className="admin-card">
              <div className="admin-card-head">
                <h2>Identitas Bisnis &amp; Default Dokumen</h2>
              </div>
              <BusinessSettingsForm initialSettings={settingsRes.data || null} />
            </section>
          }
          categoriesContent={
            <section className="admin-card">
              <div className="admin-card-head">
                <h2>Kategori Layanan</h2>
              </div>
              <ServiceCategoriesManager categories={categories} />
            </section>
          }
        />
      </div>
    </>
  );
}
