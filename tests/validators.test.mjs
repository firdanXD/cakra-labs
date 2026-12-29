import test from "node:test";
import assert from "node:assert/strict";
import {
  inquiryCreateSchema,
  quotationCreateSchema,
  quotationRespondSchema,
} from "../lib/billing/validators.js";

test("inquiryCreateSchema accepts valid customer request", () => {
  const parsed = inquiryCreateSchema.parse({
    fullName: "Budi Santoso",
    email: "budi@example.com",
    whatsapp: "+62 812-3456-7890",
    companyName: "PT Maju Jaya",
    serviceType: "Business Website",
    projectDescription:
      "Kami membutuhkan website profil perusahaan lengkap dengan halaman layanan dan artikel.",
    referenceUrl: "https://example.com",
    estimatedBudget: "Rp3.500.000 - Rp6.000.000",
    targetCompletion: "Akhir bulan depan",
    additionalNotes: "",
  });

  assert.equal(parsed.fullName, "Budi Santoso");
  assert.equal(parsed.referenceUrl, "https://example.com");
  assert.equal(parsed.additionalNotes, null);
});

test("inquiryCreateSchema rejects javascript: URLs and short descriptions", () => {
  const result = inquiryCreateSchema.safeParse({
    fullName: "A",
    email: "not-an-email",
    whatsapp: "123",
    serviceType: "Website",
    projectDescription: "Pendek",
    referenceUrl: "javascript:alert(1)",
  });

  assert.equal(result.success, false);
  const fields = result.error.issues.map((i) => i.path.join("."));
  assert.ok(fields.includes("fullName"));
  assert.ok(fields.includes("email"));
  assert.ok(fields.includes("whatsapp"));
  assert.ok(fields.includes("projectDescription"));
  assert.ok(fields.includes("referenceUrl"));
});

test("quotationRespondSchema enforces approver name or rejection reason", () => {
  assert.equal(
    quotationRespondSchema.safeParse({ decision: "approve", approvedByName: "" })
      .success,
    false,
  );
  assert.equal(
    quotationRespondSchema.safeParse({
      decision: "approve",
      approvedByName: "Siti Rahma",
    }).success,
    true,
  );
  assert.equal(
    quotationRespondSchema.safeParse({ decision: "reject", rejectedReason: "" })
      .success,
    false,
  );
  assert.equal(
    quotationRespondSchema.safeParse({
      decision: "reject",
      rejectedReason: "Perlu penyesuaian ruang lingkup fitur.",
    }).success,
    true,
  );
});

test("quotationCreateSchema requires integer non-negative IDR unit prices", () => {
  const bad = quotationCreateSchema.safeParse({
    clientId: "550e8400-e29b-41d4-a716-446655440000",
    projectName: "Website Toko Online",
    items: [
      { itemName: "Development", quantity: 1, unitPriceIdr: 1500.5 },
    ],
  });
  assert.equal(bad.success, false);

  const ok = quotationCreateSchema.safeParse({
    clientId: "550e8400-e29b-41d4-a716-446655440000",
    projectName: "Website Toko Online",
    items: [
      { itemName: "Development", quantity: 1, unitPriceIdr: 7500000 },
    ],
  });
  assert.equal(ok.success, true);
});
