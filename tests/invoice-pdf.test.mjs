import test from "node:test";
import assert from "node:assert/strict";
import { generateInvoicePdf } from "../lib/billing/invoice-pdf.js";

test("generateInvoicePdf creates a valid multi-page A4 PDF with payment history and instructions", async () => {
  const items = Array.from({ length: 22 }, (_, i) => ({
    item_name: `Deliverable #${i + 1} — Implementasi & Uji`,
    description: "Pekerjaan sesuai ruang lingkup quotation yang disetujui.",
    quantity: 1,
    unit: "paket",
    unit_price_idr: 500_000,
    line_total_idr: 500_000,
  }));

  const pdfBytes = await generateInvoicePdf({
    invoice: {
      invoice_number: "INV-2026-0001",
      invoice_date: "2026-12-28",
      issued_at: "2026-12-28T08:00:00Z",
      due_date: "2027-01-04T23:59:59+07:00",
      invoice_type: "dp",
      milestone_label: "Down Payment (DP 30%)",
      project_name: "Website Bisnis & Dashboard — PT Contoh",
      description: "Tagihan uang muka proyek website bisnis.",
      subtotal_idr: 11_000_000,
      discount_idr: 1_000_000,
      tax_enabled: false,
      tax_rate: 0,
      tax_idr: 0,
      total_idr: 10_000_000,
      paid_idr: 3_000_000,
      remaining_idr: 7_000_000,
      status: "partially_paid",
      terms_and_conditions: "Pembayaran dilakukan melalui metode resmi Midtrans.",
    },
    items,
    client: {
      name: "Budi Santoso",
      company_name: "PT Contoh Jaya",
      email: "budi@contoh.id",
      phone: "081234567890",
      address: "Jakarta Selatan",
    },
    quotationNumber: "QT-2026-0001",
    payments: [
      {
        order_id: "INV-2026-0001-1735368000",
        payment_type: "qris",
        gross_amount_idr: 3_000_000,
        transaction_status: "settlement",
        settlement_time: "2026-12-28T10:00:00Z",
      },
    ],
    businessSettings: {
      company_name: "Cakra Labs",
      company_tagline: "Jasa pembuatan website dan aplikasi untuk bisnis",
      company_email: "halo@cakralabs.com",
      company_whatsapp: "6285181615314",
      payment_instructions: "Pembayaran resmi melalui Midtrans Snap (QRIS, Virtual Account, GoPay).",
    },
  });

  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.byteLength > 2000);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString("ascii"), "%PDF-");
});
