import "server-only";

import {
  decryptPublicToken,
  encryptPublicToken,
  generateRawPublicToken,
  hashPublicToken,
  isValidPublicToken,
} from "@/lib/billing/token-crypto";

export { generateRawPublicToken, hashPublicToken, isValidPublicToken };

/**
 * Compatibility alias for Phase 1 callers.
 */
export function generatePublicToken() {
  return generateRawPublicToken();
}

function getTokenSecret() {
  const dedicated = process.env.QUOTATION_TOKEN_SECRET?.trim();
  if (dedicated) return dedicated;
  const fallback = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (fallback) return fallback;
  throw new Error(
    "QUOTATION_TOKEN_SECRET or SUPABASE_SERVICE_ROLE_KEY is required for token encryption.",
  );
}

export function createStoredTokenPair() {
  const rawToken = generateRawPublicToken();
  const tokenHash = hashPublicToken(rawToken);
  const tokenEncrypted = encryptPublicToken(rawToken, getTokenSecret());
  return { rawToken, tokenHash, tokenEncrypted };
}

export function revealStoredToken(tokenEncrypted) {
  if (!tokenEncrypted) return null;
  try {
    return decryptPublicToken(tokenEncrypted, getTokenSecret());
  } catch {
    return null;
  }
}
