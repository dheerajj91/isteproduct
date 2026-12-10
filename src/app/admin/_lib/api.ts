// Browser-side helper for calling the existing /api routes. The CMS never
// talks to Supabase directly: every read and write goes through the API,
// which checks the admin session on the server (see docs/api.md).

export type ApiMeta = { page: number; limit: number; total: number; total_pages: number | null };

export type ApiError = {
  code: string;
  message: string;
  details?: { fields?: Record<string, string>; param?: string; used_by?: { table: string; id: string }[] };
};

export type ApiResult<T> =
  | { ok: true; status: number; data: T; meta?: ApiMeta }
  | { ok: false; status: number; error: ApiError };

type Options = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  json?: unknown;
  form?: FormData;
  /** false = on 401 (session ended) return the error instead of going to the login page,
      e.g. when saving a form, so the editor's unsaved text is not lost. */
  redirectOnSignOut?: boolean;
};

/** Sends the visitor to the login page, remembering where they were. */
export function goToLogin() {
  const next = window.location.pathname + window.location.search;
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears admin data from memory
  window.location.assign(`/admin/login?next=${encodeURIComponent(next)}`);
}

export async function api<T>(path: string, { method = "GET", json, form, redirectOnSignOut = true }: Options = {}): Promise<ApiResult<T>> {
  const init: RequestInit = { method, headers: {}, cache: "no-store" };
  if (json !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(json);
  } else if (form) {
    init.body = form; // the browser sets the multipart boundary itself
  }

  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    return { ok: false, status: 0, error: { code: "network", message: "Could not reach the server. Check your connection." } };
  }

  // Session expired or signed out in another tab: back to the login page.
  if (response.status === 401 && redirectOnSignOut && !path.startsWith("/api/admin/login")) {
    goToLogin();
  }

  let body: { data?: T; meta?: ApiMeta; error?: ApiError } | null = null;
  try {
    body = await response.json();
  } catch {
    // e.g. 405 responses have no body
  }

  if (response.ok && body && "data" in body) {
    return { ok: true, status: response.status, data: body.data as T, meta: body.meta };
  }
  return {
    ok: false,
    status: response.status,
    error: body?.error ?? { code: "http_" + response.status, message: `Request failed (${response.status}).` },
  };
}

/** Builds a query string, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}
