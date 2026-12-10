import "server-only";

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { SESSION_COOKIE_OPTIONS, sessionCookieOptions } from "./cookie-options";
import type { Database } from "./database.types";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";

/**
 * Client for PUBLIC reads. It never looks at cookies, so it always acts as an
 * anonymous visitor: Row Level Security returns published content only, even
 * if the admin happens to be signed in in the same browser.
 */
export function createPublicClient() {
  return createClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Client that acts as the signed-in user, using the auth cookies of the
 * current request. Use it for login/logout and every admin operation, so that
 * Row Level Security is enforced for that user.
 *
 * Route Handlers can write the refreshed session cookies. Server Components
 * cannot; there, src/proxy.ts has already refreshed the session before the
 * page renders, so the failed write is safely ignored.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            // HttpOnly, Secure in production, SameSite=Lax, 7-day lifetime.
            cookieStore.set(name, value, sessionCookieOptions(options));
          }
        } catch {
          // Called from a Server Component: cookies are read-only there.
        }
      },
    },
  });
}
