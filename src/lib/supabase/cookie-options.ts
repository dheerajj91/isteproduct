// Cookie settings for the admin session, shared by every server-side Supabase
// client (src/lib/supabase/server.ts) and by src/proxy.ts, so a refreshed
// session is always written with the same flags as the original login.
//
// - httpOnly: page scripts cannot read the tokens, so an XSS bug cannot steal
//   the admin session. Nothing in the browser needs them: the CMS calls the
//   /api routes, which read the cookies on the server.
// - secure: sent over HTTPS only. On in production; off in development so
//   http://localhost keeps working. Set AUTH_COOKIE_SECURE=false only for a
//   production build served over plain HTTP on your own machine.
// - sameSite "lax": not sent on cross-site POST/PATCH/DELETE (CSRF defence,
//   together with the Origin check in src/lib/api/admin-auth.ts).
// - maxAge: the session cookies are rewritten on every refresh, so this is an
//   inactivity limit: 7 days without using the CMS means signing in again.
//   (The library default was 400 days.)

/** Seconds a session cookie lives after its last refresh. */
export const SESSION_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

export const SESSION_COOKIE_OPTIONS = {
  path: "/",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" && process.env.AUTH_COOKIE_SECURE !== "false",
  maxAge: SESSION_COOKIE_MAX_AGE,
} as const;

type CookieWriteOptions = { maxAge?: number; expires?: Date | number | string; [key: string]: unknown };

/**
 * The options to use for one cookie that @supabase/ssr asks us to write.
 * Call it inside every `setAll` callback. The library always writes session
 * cookies with its own 400-day maxAge (even when `cookieOptions` says
 * otherwise), so the flags are enforced here, at the point of writing.
 * Removals (maxAge 0) stay removals.
 */
export function sessionCookieOptions<T extends CookieWriteOptions>(options: T | undefined) {
  const removing = options?.maxAge === 0;
  return {
    ...options,
    ...SESSION_COOKIE_OPTIONS,
    maxAge: removing ? 0 : SESSION_COOKIE_MAX_AGE,
    expires: undefined,
  };
}
