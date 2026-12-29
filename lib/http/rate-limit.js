/**
 * Lightweight in-memory sliding-window rate limiter.
 * Note: In serverless deployments, each instance keeps its own window;
 * this mitigates burst abuse alongside edge/platform protections.
 */
const buckets = new Map();

function prune(now, windowMs) {
  if (buckets.size < 5000) return;
  for (const [key, timestamps] of buckets.entries()) {
    const active = timestamps.filter((ts) => now - ts < windowMs);
    if (active.length === 0) buckets.delete(key);
    else buckets.set(key, active);
  }
}

export function getClientIp(request) {
  const netlifyIp = request.headers.get("x-nf-client-connection-ip");
  if (netlifyIp) return netlifyIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "unknown";
}

export function checkRateLimit({ key, limit = 10, windowMs = 60_000 }) {
  const now = Date.now();
  prune(now, windowMs);

  const history = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (history.length >= limit) {
    const oldest = history[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000),
    );
    buckets.set(key, history);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  history.push(now);
  buckets.set(key, history);
  return {
    allowed: true,
    remaining: Math.max(0, limit - history.length),
    retryAfterSeconds: 0,
  };
}
