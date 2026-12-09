import "server-only";

import { unstable_rethrow } from "next/navigation";

// Every endpoint answers in one of two shapes:
//   success: { "data": ..., "meta"?: {...} }
//   error:   { "error": { "code": "...", "message": "...", "details"?: {...} } }

export type ErrorCode =
  | "invalid_request"
  | "validation_failed"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "payload_too_large"
  | "unsupported_media_type"
  | "rate_limited"
  | "server_error";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, init?: { status?: number; meta?: Record<string, unknown> }) {
  const body = init?.meta ? { data, meta: init.meta } : { data };
  return Response.json(body, { status: init?.status ?? 200, headers: NO_STORE });
}

export function fail(
  status: number,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
  headers?: Record<string, string>,
) {
  return Response.json(
    { error: details ? { code, message, details } : { code, message } },
    { status, headers: { ...NO_STORE, ...headers } },
  );
}

export const notFound = (what = "Resource") => fail(404, "not_found", `${what} not found.`);

/** The subset of a Supabase/PostgREST error that we look at. */
type DbError = { code?: string; message?: string; details?: string | null; hint?: string | null };

/**
 * Turns a database error into a safe HTTP response. Raw database messages are
 * logged on the server but never sent to the client.
 */
export function dbError(error: DbError, context: string) {
  switch (error.code) {
    case "23505": // unique_violation
      return fail(409, "conflict", "Another record already uses this value (for example the slug).");
    case "23503": // foreign_key_violation
      return fail(
        409,
        "conflict",
        "This change refers to a record that does not exist, or the record is still in use.",
      );
    case "23514": // check_violation
    case "23502": // not_null_violation
    case "22P02": // invalid_text_representation (bad uuid, enum...)
    case "22007": // invalid_datetime_format
    case "22008": // datetime_field_overflow
      return fail(400, "validation_failed", "The data does not meet the database rules.");
    case "42501": // insufficient_privilege (RLS or grants)
      return fail(403, "forbidden", "You are not allowed to do this.");
    case "PGRST116": // .single() found no row
      return notFound();
    case "PGRST103": // range not satisfiable: ?page= is past the last page
      return fail(400, "invalid_request", '"page" is beyond the last page.', { param: "page" });
    default:
      console.error(`[api] ${context}:`, error);
      return fail(500, "server_error", "Something went wrong. Please try again later.");
  }
}

export function serverError(context: string, err: unknown) {
  console.error(`[api] ${context}:`, err);
  return fail(500, "server_error", "Something went wrong. Please try again later.");
}

// ---------------------------------------------------------------------------
// Query string helpers
// ---------------------------------------------------------------------------

export type Pagination = { page: number; limit: number; from: number; to: number };

export class ParamError extends Error {
  constructor(
    public readonly param: string,
    message: string,
  ) {
    super(message);
  }
}

/** Reads ?page= (default 1) and ?limit= (default 20, max 50). */
export function readPagination(params: URLSearchParams, defaultLimit = 20, maxLimit = 50): Pagination {
  const page = readInt(params, "page", 1, 1, 10_000);
  const limit = readInt(params, "limit", defaultLimit, 1, maxLimit);
  const from = (page - 1) * limit;
  return { page, limit, from, to: from + limit - 1 };
}

export function pageMeta(p: Pagination, total: number | null) {
  const count = total ?? 0;
  return { page: p.page, limit: p.limit, total: count, total_pages: Math.ceil(count / p.limit) };
}

function readInt(params: URLSearchParams, name: string, fallback: number, min: number, max: number) {
  const raw = params.get(name);
  if (raw === null || raw === "") return fallback;
  if (!/^\d+$/.test(raw)) throw new ParamError(name, `"${name}" must be a whole number.`);
  const n = Number(raw);
  if (n < min || n > max) throw new ParamError(name, `"${name}" must be between ${min} and ${max}.`);
  return n;
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isSlug = (s: string) => s.length <= 200 && SLUG_RE.test(s);
export const isUuid = (s: string) => UUID_RE.test(s);

/** Reads an optional slug parameter such as ?area=bandra. */
export function readSlugParam(params: URLSearchParams, name: string): string | undefined {
  const raw = params.get(name);
  if (raw === null || raw === "") return undefined;
  if (!isSlug(raw)) throw new ParamError(name, `"${name}" must be a slug such as "bandra".`);
  return raw;
}

/**
 * Reads ?q= for text search. Keeps letters (any language), digits, spaces and
 * a few harmless punctuation marks, so the value is always safe to place in a
 * database filter. Returns undefined when empty.
 */
export function readSearchParam(params: URLSearchParams, name = "q", minLength = 0): string | undefined {
  const raw = params.get(name) ?? "";
  const cleaned = raw
    .replace(/[^\p{L}\p{N}\s'&.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length > 100) throw new ParamError(name, `"${name}" must be at most 100 characters.`);
  if (cleaned === "") {
    if (minLength > 0) throw new ParamError(name, `"${name}" is required.`);
    return undefined;
  }
  if (cleaned.length < minLength) {
    throw new ParamError(name, `"${name}" must be at least ${minLength} characters.`);
  }
  return cleaned;
}

/** ilike pattern for a value returned by readSearchParam (inside an .or() filter). */
export const likePattern = (q: string) => `"%${q}%"`;

/** Reads an optional ISO 8601 date or date-time such as 2026-12-31 or 2026-12-31T18:00:00+05:30. */
export function readDateParam(params: URLSearchParams, name: string): string | undefined {
  const raw = params.get(name);
  if (raw === null || raw === "") return undefined;
  const iso = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})?)?$/;
  const time = Date.parse(raw);
  if (!iso.test(raw) || Number.isNaN(time)) {
    throw new ParamError(name, `"${name}" must be a date like 2026-12-31 or 2026-12-31T18:00:00+05:30.`);
  }
  return new Date(time).toISOString();
}

export function readBooleanParam(params: URLSearchParams, name: string): boolean {
  const raw = params.get(name);
  if (raw === null || raw === "" || raw === "false" || raw === "0") return false;
  if (raw === "true" || raw === "1") return true;
  throw new ParamError(name, `"${name}" must be true or false.`);
}

/**
 * Wraps a handler so invalid query parameters become a 400 and anything
 * unexpected becomes a logged 500, instead of an HTML error page.
 */
export function handle<Args extends unknown[]>(
  name: string,
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (err) {
      // Let Next.js handle its own internal signals (e.g. "stop prerendering
      // here, this route is dynamic") instead of reporting them as errors.
      unstable_rethrow(err);
      if (err instanceof ParamError) {
        return fail(400, "invalid_request", err.message, { param: err.param });
      }
      return serverError(name, err);
    }
  };
}

/** Reads a JSON object body, with a size cap. Returns a Response on failure. */
export async function readJsonBody(
  request: Request,
  maxBytes = 64 * 1024,
): Promise<Record<string, unknown> | Response> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    return fail(415, "unsupported_media_type", 'Send the body as JSON with "Content-Type: application/json".');
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return fail(413, "payload_too_large", "The request body is too large.");

  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    return fail(413, "payload_too_large", "The request body is too large.");
  }
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail(400, "invalid_request", "The body must be a JSON object.");
    }
    return parsed as Record<string, unknown>;
  } catch {
    return fail(400, "invalid_request", "The body is not valid JSON.");
  }
}

/** Best-effort client IP. Trust it only behind a proxy that sets the header (e.g. Vercel). */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
