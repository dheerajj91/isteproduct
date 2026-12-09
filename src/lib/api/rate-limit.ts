import "server-only";

import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { clientIdFromHeaders, parseTrustedProxy } from "./rate-limit-keys";

/**
 * Fixed-window rate limiting, shared by every server instance.
 *
 * The counters live in the database (public.rate_limits, migration 003) and
 * are updated by one atomic function, so limits hold across serverless
 * instances and restarts, and concurrent requests cannot slip past together.
 * Only the server can touch them: the calls use the service role.
 *
 * If the database cannot be reached, the request is still limited, using
 * this process's memory as before, and the failure is logged. That keeps
 * abuse protection on without taking the endpoint down.
 */

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export async function rateLimit(key: string, max: number, windowMs: number): Promise<RateLimitResult> {
  try {
    const { data, error } = await createServiceRoleClient().rpc("rate_limit_hit", {
      p_key: key,
      p_max: max,
      p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)),
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("rate_limit_hit returned no row");
    return row.allowed ? { allowed: true } : { allowed: false, retryAfterSeconds: row.retry_after_seconds };
  } catch (err) {
    console.error("[rate-limit] shared store unavailable, using this server's memory:", err);
    return memoryRateLimit(key, max, windowMs);
  }
}

/** Clears one counter, e.g. an account's failed sign-ins after a successful one. */
export async function resetRateLimit(key: string): Promise<void> {
  memory.delete(key);
  const { error } = await createServiceRoleClient().from("rate_limits").delete().eq("key", key);
  if (error) console.error("[rate-limit] could not reset a counter:", error);
}

// -----------------------------------------------------------------------------
// Who is the client? (see rate-limit-keys.ts and TRUSTED_PROXY in docs/api.md)
// -----------------------------------------------------------------------------

const trusted = parseTrustedProxy(process.env.TRUSTED_PROXY);
let warned = false;

/** The id this request is counted under: a client IP / IPv6 /64, or "untrusted". */
export function clientId(request: Request): string {
  if (!warned) {
    warned = true;
    if (trusted.error) console.error(`[rate-limit] ${trusted.error}`);
    else if (trusted.proxy.kind === "none" && process.env.NODE_ENV === "production") {
      console.warn(
        "[rate-limit] TRUSTED_PROXY is not set, so all visitors share one rate-limit counter. " +
          "Set it to match your hosting (see docs/api.md, Rate limiting).",
      );
    }
  }
  return clientIdFromHeaders(request.headers, trusted.proxy);
}

// -----------------------------------------------------------------------------
// Fallback: this process's memory (used only if the database call fails)
// -----------------------------------------------------------------------------

type Bucket = { count: number; resetAt: number };

// Kept on globalThis so hot reloads in development do not reset it.
const memory: Map<string, Bucket> = ((globalThis as { __mlRateLimit?: Map<string, Bucket> }).__mlRateLimit ??=
  new Map());

function memoryRateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (memory.size > 10_000) {
    for (const [k, b] of memory) if (b.resetAt <= now) memory.delete(k);
  }
  const bucket = memory.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (bucket.count >= max) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true };
}
