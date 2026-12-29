import test from "node:test";
import assert from "node:assert/strict";
import {
  businessSettingsSchema,
  clientSchema,
  inquiryUpdateSchema,
  linkClientToInquirySchema,
  serviceCategoryCreateSchema,
} from "../lib/billing/validators.js";

test("clientSchema validates client CRUD inputs cleanly", () => {
  const ok = clientSchema.parse({
    name: "PT Nusantara Digital",
    companyName: "Nusantara Digital",
    email: "finance@nusantara.id",
    phone: "0812-0000-1111",
    address: "Jakarta Selatan",
    taxId: "",
    notes: "",
  });
  assert.equal(ok.name, "PT Nusantara Digital");
  assert.equal(ok.taxId, null);

  assert.equal(clientSchema.safeParse({ name: "A" }).success, false);
  assert.equal(
    clientSchema.safeParse({ name: "Valid Name", email: "not-email" }).success,
    false,
  );
});

test("inquiryUpdateSchema enforces valid statuses and non-empty updates", () => {
  assert.equal(inquiryUpdateSchema.safeParse({}).success, false);
  const partial = inquiryUpdateSchema.parse({ status: "reviewing" });
  assert.equal(partial.status, "reviewing");
  assert.equal(partial.internalNotes, undefined);
  assert.equal(
    inquiryUpdateSchema.safeParse({ status: "unknown_status" }).success,
    false,
  );
});

test("linkClientToInquirySchema supports existing UUID or create_from_inquiry", () => {
  assert.equal(
    linkClientToInquirySchema.safeParse({
      mode: "existing",
      clientId: "550e8400-e29b-41d4-a716-446655440000",
    }).success,
    true,
  );
  assert.equal(
    linkClientToInquirySchema.safeParse({
      mode: "existing",
      clientId: "not-a-uuid",
    }).success,
    false,
  );
  assert.equal(
    linkClientToInquirySchema.safeParse({ mode: "create_from_inquiry" })
      .success,
    true,
  );
});

test("businessSettingsSchema validates defaults and rejects out-of-range values", () => {
  const ok = businessSettingsSchema.parse({
    companyName: "Cakra Labs",
    companyEmail: "halo@cakralabs.com",
    companyWhatsapp: "6285181615314",
    defaultTaxEnabled: false,
    defaultTaxRate: 11,
    defaultDpPercentage: 30,
    defaultQuotationValidityDays: 14,
  });
  assert.equal(ok.companyName, "Cakra Labs");
  assert.equal(ok.defaultDpPercentage, 30);

  assert.equal(
    businessSettingsSchema.safeParse({
      companyName: "Cakra Labs",
      defaultDpPercentage: 150,
    }).success,
    false,
  );
});

test("serviceCategoryCreateSchema validates slugs and optional prices", () => {
  const ok = serviceCategoryCreateSchema.parse({
    slug: "mobile-app",
    name: "Mobile App",
    startingPriceIdr: "",
    priceConfirmed: false,
  });
  assert.equal(ok.startingPriceIdr, null);

  assert.equal(
    serviceCategoryCreateSchema.safeParse({
      slug: "Bad Slug!",
      name: "Mobile App",
    }).success,
    false,
  );
});
