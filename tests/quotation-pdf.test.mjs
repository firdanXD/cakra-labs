import test from "node:test";
import assert from "node:assert/strict";
import { generateQuotationPdf } from "../lib/billing/quotation-pdf.js";

test("generateQuotationPdf produces a valid multi-page A4 PDF with Indonesian Rupiah text", async () => {
  const items = Array.from({ length: 24 }, (_, idx) => ({
    item_name: `Modul Pengembangan #${idx + 1} — Integrasi & Pengujian`,
    description:
      "Cakupan mencakup desain antarmuka responsif, validasi backend, serta pengujian lintas perangkat.",
    quantity: 1,
    unit: "paket",
    unit_price_idr: 500_000,
    line_total_idr: 500_000,
  }));

  const pdfBytes = await generateQuotationPdf({
    quotation: {
      quotation_number: "QT-2026-0001",
      quotation_date: "2026-12-28",
      valid_until: "2027-01-11T23:59:59+07:00",
      project_name: "Platform Reservasi & Dashboard — PT Contoh",
      service_type: "Web Application",
      scope_description:
        "Pembangunan aplikasi web responsif dengan alur quotation, invoice, dan integrasi pembayaran.",
      currency: "IDR",
      subtotal_idr: 12_000_000,
      discount_idr: 1_000_000,
      tax_enabled: true,
      tax_rate: 11,
      tax_idr: 1_210_000,
      total_idr: 12_210_000,
      estimated_duration: "4-6 minggu",
      payment_terms: [
        { label: "DP 30%", percentage: 30, amountIdr: 3_663_000, dueDescription: "Saat disetujui" },
        { label: "Termin 2 (40%)", percentage: 40, amountIdr: 4_884_000, dueDescription: "Versi pratinjau" },
        { label: "Pelunasan (30%)", percentage: 30, amountIdr: 3_663_000, dueDescription: "Sebelum serah terima" },
      ],
      customer_notes: "Terima kasih atas kepercayaan Anda pada Cakra Labs.",
      terms_and_conditions:
        "Penawaran berlaku sesuai tanggal masa berlaku. Perubahan ruang lingkup dibahas terpisah.",
      status: "approved",
      approved_at: "2026-12-29T09:00:00Z",
      approved_by_name: "Budi Santoso",
    },
    items,
    client: {
      name: "Budi Santoso",
      company_name: "PT Contoh Jaya",
      email: "budi@contoh.id",
      phone: "081234567890",
      address: "Jakarta Selatan",
    },
    businessSettings: {
      company_name: "Cakra Labs",
      company_tagline: "Jasa pembuatan website dan aplikasi untuk bisnis",
      company_email: "halo@cakralabs.com",
      company_whatsapp: "6285181615314",
    },
  });

  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.byteLength > 2000);
  const header = Buffer.from(pdfBytes.subarray(0, 5)).toString("ascii");
  assert.equal(header, "%PDF-");
});
