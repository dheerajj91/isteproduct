import "server-only";

import type { User } from "@supabase/supabase-js";

import { createSessionClient } from "@/lib/supabase/server";
import { fail } from "./http";

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;

export type AdminContext = {
  supabase: SessionClient;
  user: User;
  profile: { id: string; display_name: string };
};

/**
 * Rejects state-changing requests sent from another website (CSRF).
 * Browsers always send an Origin header on POST/PATCH/DELETE; it must
 * match this server's own host.
 */
export function checkSameOrigin(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
  const origin = request.headers.get("origin");
  if (!origin) return null; // non-browser clients (curl, tests) send no Origin
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    if (new URL(origin).host === host) return null;
  } catch {
    // fall through
  }
  return fail(403, "forbidden", "Cross-site requests are not allowed.");
}

/**
 * Call at the top of EVERY admin route handler.
 *
 *   const auth = await requireAdmin(request);
 *   if (auth instanceof Response) return auth;
 *   const { supabase } = auth;   // acts as the admin; RLS still applies
 *
 * 1. Verifies the session with the Supabase Auth server (getUser, not
 *    getSession, which would trust the cookie without checking it).
 * 2. Confirms the user is THE admin: a row in public.profiles. RLS lets a
 *    user read only their own profile, and only the admin has one.
 *
 * Returns 401 when not signed in and 403 when signed in but not the admin.
 * Even if this check were skipped, RLS would still block every write.
 */
export async function requireAdmin(request: Request): Promise<AdminContext | Response> {
  const crossSite = checkSameOrigin(request);
  if (crossSite) return crossSite;

  const result = await verifyAdmin();
  if (result.status === "signed_out") return fail(401, "unauthorized", "Sign in as the administrator first.");
  if (result.status === "not_admin") return fail(403, "forbidden", "This account is not the site administrator.");
  if (result.status === "error") return fail(500, "server_error", "Could not verify the administrator.");
  return result.admin;
}

export type AdminCheck =
  | { status: "ok"; admin: AdminContext }
  | { status: "signed_out" }
  | { status: "not_admin" }
  | { status: "error" };

/**
 * The admin check itself, shared by the API (requireAdmin above) and the
 * /admin pages (src/app/admin/(cms)/layout.tsx), so both use the same rule.
 */
export async function verifyAdmin(): Promise<AdminCheck> {
  const supabase = await createSessionClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { status: "signed_out" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[api] verifyAdmin profile lookup:", profileError);
    return { status: "error" };
  }
  if (!profile) return { status: "not_admin" };

  return { status: "ok", admin: { supabase, user, profile } };
}
