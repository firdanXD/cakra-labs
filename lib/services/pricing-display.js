import { formatIdr } from "../billing/format.js";

export const NEUTRAL_UNCONFIRMED_PRICE_TEXT =
  "Harga disesuaikan dengan kebutuhan dan ruang lingkup proyek";

export const INTERNAL_PRICE_PLACEHOLDER_RE = /\s*\(menunggu konfirmasi[^)]*\)/gi;

export function sanitizePublicPriceLabel(label) {
  if (typeof label !== "string") return null;
  const cleaned = label.replace(INTERNAL_PRICE_PLACEHOLDER_RE, "").trim();
  return cleaned || null;
}

export function getPublicServicePricingSummary(category) {
  if (!category || category.price_confirmed !== true) {
    return {
      confirmed: false,
      priceLabel: NEUTRAL_UNCONFIRMED_PRICE_TEXT,
      durationLabel: null,
    };
  }

  const cleanLabel = sanitizePublicPriceLabel(category.price_range_label);
  const priceLabel =
    cleanLabel ||
    (category.starting_price_idr !== null &&
    category.starting_price_idr !== undefined
      ? `Mulai ${formatIdr(category.starting_price_idr)}`
      : NEUTRAL_UNCONFIRMED_PRICE_TEXT);

  const durationLabel =
    typeof category.estimated_duration === "string" &&
    category.estimated_duration.trim()
      ? category.estimated_duration.trim()
      : null;

  return {
    confirmed: true,
    priceLabel,
    durationLabel,
  };
}

export function sanitizePublicServiceCategory(category) {
  const summary = getPublicServicePricingSummary(category);
  return {
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    starting_price_idr: summary.confirmed
      ? (category.starting_price_idr ?? null)
      : null,
    price_range_label: summary.priceLabel,
    price_confirmed: Boolean(category.price_confirmed),
    estimated_duration: summary.confirmed ? summary.durationLabel : null,
    sort_order: category.sort_order,
  };
}
