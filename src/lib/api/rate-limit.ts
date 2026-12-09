import "server-only";

/**
 * Simple fixed-window rate limiter kept in server memory.
 *
 * Good enough for one server process (local dev, a single Node server).
 * On serverless hosting each instance has its own memory, so limits are per
 * instance. Before launch, move this to a shared store (for example Upstash
 * Redis or a database table) if abuse becomes a problem.
 */
type Bucket = { count: number; resetAt: number };

// Kept on globalThis so hot reloads in development do not reset it.
const store: Map<string, Bucket> = ((globalThis as { __mlRateLimit?: Map<string, Bucket> }).__mlRateLimit ??=
  new Map());

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function rateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now();

  // Occasionally drop expired buckets so the map cannot grow forever.
  if (store.size > 10_000) {
    for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
  }

  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (bucket.count >= max) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true };
}
