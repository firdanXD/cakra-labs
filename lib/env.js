/**
 * Safe environment variable helpers.
 * Server-only secrets must never be exposed with NEXT_PUBLIC_ prefixes.
 */

export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function getCompanyDefaults() {
  return {
    name: process.env.NEXT_PUBLIC_COMPANY_NAME || "Cakra Labs",
    email: process.env.NEXT_PUBLIC_COMPANY_EMAIL || "",
    whatsapp: process.env.NEXT_PUBLIC_COMPANY_WHATSAPP || "6285181615314",
    address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS || "",
  };
}

export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  return { url, anonKey };
}

export function isSupabasePublicConfigured() {
  const { url, anonKey } = getSupabasePublicConfig();
  return Boolean(url && anonKey);
}

export function getSupabaseServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
}

export function isSupabaseConfigured() {
  return isSupabasePublicConfigured() && Boolean(getSupabaseServiceRoleKey());
}

export function isMidtransProduction() {
  return String(process.env.MIDTRANS_IS_PRODUCTION || "").toLowerCase() === "true";
}

export function getMidtransClientKey() {
  return process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() || "";
}

export function getMidtransServerConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() || "";
  const clientKey = getMidtransClientKey();
  const isProduction = isMidtransProduction();
  return { serverKey, clientKey, isProduction };
}

export function isMidtransConfigured() {
  const { serverKey, clientKey } = getMidtransServerConfig();
  return Boolean(serverKey && clientKey);
}
