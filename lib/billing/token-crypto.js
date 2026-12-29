import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/**
 * Pure cryptographic helpers for quotation/invoice public tokens.
 * Kept free of "server-only" so Node unit tests can exercise them directly.
 */

export function generateRawPublicToken() {
  return randomBytes(32).toString("base64url");
}

export function isValidPublicToken(token) {
  return typeof token === "string" && /^[A-Za-z0-9_-]{32,128}$/.test(token);
}

export function hashPublicToken(rawToken) {
  return createHash("sha256").update(String(rawToken), "utf8").digest("hex");
}

function deriveKey(secret) {
  if (!secret || typeof secret !== "string") {
    throw new Error("Token encryption secret is required.");
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

export function encryptPublicToken(rawToken, secret) {
  const key = deriveKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(String(rawToken), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

export function decryptPublicToken(payload, secret) {
  if (!payload || typeof payload !== "string") return null;
  try {
    const key = deriveKey(secret);
    const buffer = Buffer.from(payload, "base64url");
    if (buffer.length <= 28) return null;
    const iv = buffer.subarray(0, 12);
    const authTag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}
