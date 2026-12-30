import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  NEUTRAL_UNCONFIRMED_PRICE_TEXT,
  getPublicServicePricingSummary,
  sanitizePublicPriceLabel,
  sanitizePublicServiceCategory,
} from "../lib/services/pricing-display.js";
import {
  serviceCategoryCreateSchema,
  serviceCategoryUpdateSchema,
} from "../lib/billing/validators.js";
import { plans } from "../components/pricing.js";
import { DEFAULT_SERVICE_CATEGORIES } from "../lib/services/default-categories.js";
import { formatEventMeta } from "../lib/billing/format.js";

test("unconfirmed service categories never expose internal placeholders or draft prices", () => {
  const raw = {
    id: "3b05406a-b6ec-4b35-92cd-377c3818904b",
    slug: "landing-page-website",
    name: "Landing Page Website",
    description: "Satu halaman untuk kampanye, produk, atau acara.",
    starting_price_idr: 500000,
    price_range_label: "Mulai Rp500.000 (menunggu konfirmasi rentang akhir)",
    price_confirmed: false,
    estimated_duration: "5-7 hari kerja",
    sort_order: 1,
  };

  const summary = getPublicServicePricingSummary(raw);
  assert.equal(summary.confirmed, false);
  assert.equal(summary.priceLabel, NEUTRAL_UNCONFIRMED_PRICE_TEXT);
  assert.equal(summary.durationLabel, null);

  const sanitized = sanitizePublicServiceCategory(raw);
  assert.equal(sanitized.starting_price_idr, null);
  assert.equal(sanitized.estimated_duration, null);
  assert.equal(sanitized.price_confirmed, false);
  assert.equal(sanitized.price_range_label, NEUTRAL_UNCONFIRMED_PRICE_TEXT);
  assert.equal(/menunggu konfirmasi/i.test(sanitized.price_range_label), false);
});

test("confirmed service categories expose cleaned price label, IDR amount, and duration", () => {
  const raw = {
    id: "f60f0bc7-94cd-41ae-8034-b58103a48157",
    slug: "business-website",
    name: "Business Website",
    description: "Profil perusahaan.",
    starting_price_idr: 3500000,
    price_range_label: "Rp3.500.000 - Rp7.000.000",
    price_confirmed: true,
    estimated_duration: "2-3 minggu",
    sort_order: 3,
  };

  const summary = getPublicServicePricingSummary(raw);
  assert.equal(summary.confirmed, true);
  assert.equal(summary.priceLabel, "Rp3.500.000 - Rp7.000.000");
  assert.equal(summary.durationLabel, "2-3 minggu");

  const sanitized = sanitizePublicServiceCategory(raw);
  assert.equal(sanitized.starting_price_idr, 3500000);
  assert.equal(sanitized.price_confirmed, true);
  assert.equal(sanitized.estimated_duration, "2-3 minggu");

  assert.equal(
    sanitizePublicPriceLabel("Mulai Rp500.000 (menunggu konfirmasi rentang akhir)"),
    "Mulai Rp500.000",
  );
  assert.equal(
    getPublicServicePricingSummary({
      ...raw,
      price_range_label: "",
    }).priceLabel.includes("3.500.000"),
    true,
  );
});

test("serviceCategoryUpdateSchema validates valid edits and rejects invalid inputs", () => {
  // Valid full edit (unconfirmed)
  const full = serviceCategoryUpdateSchema.parse({
    name: "Landing Page Website",
    description: "Satu halaman promosi.",
    startingPriceIdr: "500000",
    priceRangeLabel: "Mulai Rp500.000",
    estimatedDuration: "5-7 hari kerja",
    isActive: true,
    priceConfirmed: false,
  });
  assert.equal(full.startingPriceIdr, 500000);
  assert.equal(full.priceConfirmed, false);

  // Valid partial toggle
  const toggle = serviceCategoryUpdateSchema.parse({ isActive: false });
  assert.equal(toggle.isActive, false);
  assert.equal(toggle.startingPriceIdr, undefined);

  // Whitespace startingPriceIdr converts to null
  const cleared = serviceCategoryUpdateSchema.parse({ startingPriceIdr: "   " });
  assert.equal(cleared.startingPriceIdr, null);

  // Valid confirmed price
  const confirmed = serviceCategoryUpdateSchema.parse({
    startingPriceIdr: 3500000,
    priceRangeLabel: "Rp3.500.000 - Rp6.500.000",
    priceConfirmed: true,
  });
  assert.equal(confirmed.priceConfirmed, true);

  // Invalid cases
  assert.equal(serviceCategoryUpdateSchema.safeParse({}).success, false);
  assert.equal(serviceCategoryUpdateSchema.safeParse({ name: "A" }).success, false);
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({ startingPriceIdr: -1000 }).success,
    false,
  );
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({ startingPriceIdr: 12.5 }).success,
    false,
  );
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({ startingPriceIdr: true }).success,
    false,
  );
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({ startingPriceIdr: "abc" }).success,
    false,
  );
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({
      startingPriceIdr: null,
      priceRangeLabel: "",
      priceConfirmed: true,
    }).success,
    false,
  );
  assert.equal(
    serviceCategoryUpdateSchema.safeParse({
      startingPriceIdr: 500000,
      priceRangeLabel: "Mulai Rp500.000 (menunggu konfirmasi rentang akhir)",
      priceConfirmed: true,
    }).success,
    false,
  );
  assert.equal(
    serviceCategoryCreateSchema.safeParse({
      slug: "new-cat",
      name: "New Cat",
      priceConfirmed: true,
    }).success,
    false,
  );
});

test("homepage pricing plans link to matching service_categories slugs and reflect confirmed pricing only", () => {
  const validSlugs = new Set(DEFAULT_SERVICE_CATEGORIES.map((c) => c.slug));
  assert.equal(plans.length, 3);
  assert.deepEqual(
    plans.map((p) => ({
      slug: p.serviceSlug,
      price: p.price,
      priceLabel: p.priceLabel ?? null,
    })),
    [
      { slug: "landing-page-website", price: "500 rb", priceLabel: null },
      { slug: "business-website", price: "3,5 jt", priceLabel: null },
      {
        slug: "e-commerce-website",
        price: null,
        priceLabel: "Berdasarkan Penawaran",
      },
    ],
  );
  assert.equal(
    plans.some((p) => String(p.price || "").includes("7,5")),
    false,
  );
  for (const plan of plans) {
    assert.equal(
      validSlugs.has(plan.serviceSlug),
      true,
      `Slug ${plan.serviceSlug} harus cocok dengan service_categories`,
    );
  }
});

test("audit action for business settings is unified and backward compatible", () => {
  assert.deepEqual(formatEventMeta("business_settings.updated"), {
    label: "Pengaturan Diperbarui",
    tone: "info",
  });
  assert.deepEqual(formatEventMeta("settings.updated"), {
    label: "Pengaturan Diperbarui",
    tone: "info",
  });

  const routeSource = fs.readFileSync(
    path.join(process.cwd(), "app/api/admin/settings/route.js"),
    "utf8",
  );
  assert.equal(routeSource.includes('action: "business_settings.updated"'), true);
  assert.equal(routeSource.includes('action: "settings.updated"'), false);
});
