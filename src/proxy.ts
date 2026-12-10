import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_OPTIONS, sessionCookieOptions } from "@/lib/supabase/cookie-options";

// Runs before every /admin page (see `matcher` below; the public site and
// the /api routes are not affected).
//
// 1. Refreshes the Supabase session and writes the new cookies, so the page
//    and later API calls all see a valid session. (Server Components cannot
//    write cookies themselves.)
// 2. Redirects visitors with no session to /admin/login. This is only a fast
//    first check: the admin layout verifies the account on the server, and
//    every /api/admin route checks again before returning any data.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: SESSION_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          // Same flags as at login: HttpOnly, Secure in production, SameSite=Lax, 7 days.
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, sessionCookieOptions(options));
          }
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    },
  );

  // getUser() checks the token with Supabase Auth and refreshes it if needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";

  if (!user && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  // Admin pages are private: never cache them, never index them.
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
