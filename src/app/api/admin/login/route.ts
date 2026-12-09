import { checkSameOrigin } from "@/lib/api/admin-auth";
import { clientIp, fail, handle, ok, readJsonBody } from "@/lib/api/http";
import { rateLimit } from "@/lib/api/rate-limit";
import { str } from "@/lib/api/validation";
import { createSessionClient } from "@/lib/supabase/server";

// POST /api/admin/login   body: { email, password }
// Signs the administrator in. The session is stored in HTTP-only cookies set
// on this response; later admin requests from the same browser send them back.
// There is no sign-up endpoint: the admin account is created by the developer.
export const POST = handle("POST /api/admin/login", async (request: Request) => {
  const crossSite = checkSameOrigin(request);
  if (crossSite) return crossSite;

  const limit = rateLimit(`login:${clientIp(request)}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return fail(
      429,
      "rate_limited",
      "Too many sign-in attempts. Please wait and try again.",
      { retry_after_seconds: limit.retryAfterSeconds },
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  const body = await readJsonBody(request, 4 * 1024);
  if (body instanceof Response) return body;

  const email = str(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return fail(400, "validation_failed", "Email and password are required.", {
      fields: {
        ...(email ? {} : { email: "Email is required." }),
        ...(password ? {} : { password: "Password is required." }),
      },
    });
  }

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.status === 429) return fail(429, "rate_limited", "Too many sign-in attempts. Please wait.");
    // Same message for unknown email and wrong password.
    return fail(401, "unauthorized", "Email or password is incorrect.");
  }

  // A valid account is not enough: it must be THE admin (row in profiles).
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut({ scope: "local" }); // clears the cookies just set
    return fail(403, "forbidden", "This account is not the site administrator.");
  }

  return ok({
    user: { id: data.user.id, email: data.user.email },
    profile,
    session_expires_at: data.session?.expires_at ?? null,
  });
});
