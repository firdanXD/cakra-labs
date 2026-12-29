import "@/styles/quote-form.css";
import Link from "next/link";
import RequestQuoteForm from "@/components/RequestQuoteForm";
import { whatsappUrl } from "@/components/whatsapp";
import { isSupabasePublicConfigured } from "@/lib/env";
import { DEFAULT_SERVICE_CATEGORIES } from "@/lib/services/default-categories";
import { sanitizePublicServiceCategory } from "@/lib/services/pricing-display";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ajukan Penawaran | Cakra Labs",
  description:
    "Kirim kebutuhan website atau aplikasi Anda untuk menerima penawaran harga (quotation) resmi dari Cakra Labs.",
};

async function loadServiceCategories() {
  if (!isSupabasePublicConfigured()) {
    return {
      categories: DEFAULT_SERVICE_CATEGORIES.map(sanitizePublicServiceCategory),
      supabaseReady: false,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("service_categories")
      .select(
        "id, slug, name, description, starting_price_idr, price_range_label, price_confirmed, estimated_duration",
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data?.length) {
      return {
        categories: DEFAULT_SERVICE_CATEGORIES.map(sanitizePublicServiceCategory),
        supabaseReady: true,
      };
    }

    return {
      categories: data.map(sanitizePublicServiceCategory),
      supabaseReady: true,
    };
  } catch {
    return {
      categories: DEFAULT_SERVICE_CATEGORIES.map(sanitizePublicServiceCategory),
      supabaseReady: false,
    };
  }
}

export default async function RequestQuotePage({ searchParams }) {
  const params = await searchParams;
  const initialServiceSlug = String(params?.service || params?.paket || "");
  const { categories, supabaseReady } = await loadServiceCategories();

  return (
    <main className="rq-page">
      <div className="rq-wrap">
        <header className="rq-head">
          <span className="eyebrow">Permintaan Penawaran</span>
          <h1>Ceritakan proyek Anda, terima quotation terukur.</h1>
          <p>
            Biaya layanan website dan aplikasi disesuaikan dengan ruang lingkup
            fitur yang Anda butuhkan. Lengkapi formulir berikut agar tim Cakra
            Labs dapat menyusun penawaran resmi untuk Anda.
          </p>
        </header>

        <div className="rq-grid">
          <section className="rq-card" aria-label="Formulir permintaan penawaran">
            <RequestQuoteForm
              categories={categories}
              initialServiceSlug={initialServiceSlug}
              supabaseReady={supabaseReady}
            />
          </section>

          <aside className="rq-aside" aria-label="Alur pemesanan layanan">
            <h2>Bagaimana prosesnya?</h2>
            <ol className="rq-steps">
              <li>Anda mengisi formulir kebutuhan proyek dan mendapat nomor inquiry.</li>
              <li>Tim Cakra Labs meninjau fitur, kompleksitas, dan estimasi jadwal.</li>
              <li>Kami mengirimkan tautan quotation resmi dalam Rupiah (IDR).</li>
              <li>Setelah quotation Anda setujui, invoice diterbitkan (penuh atau termin/DP).</li>
              <li>Pembayaran dilakukan melalui metode resmi Midtrans pada halaman invoice.</li>
            </ol>

            <p>
              Tidak ada transaksi pembayaran pada tahap pengiriman formulir ini.
            </p>

            <div>
              <h2>Lebih nyaman berdiskusi cepat?</h2>
              <p style={{ marginTop: 6 }}>
                Anda tetap dapat langsung berkonsultasi bersama kami melalui
                WhatsApp.
              </p>
              <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
                <a className="btn btn-light" href={whatsappUrl}>
                  Chat WhatsApp
                </a>
                <Link className="link" href="/#harga" style={{ alignSelf: "center" }}>
                  Lihat kisaran paket
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
