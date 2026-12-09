import { checkSameOrigin } from "@/lib/api/admin-auth";
import { fail, handle, ok, readJsonBody } from "@/lib/api/http";
import { clientId, rateLimit, resetRateLimit } from "@/lib/api/rate-limit";
import { loginAccountKey, loginClientKey } from "@/lib/api/rate-limit-keys";
import { str } from "@/lib/api/validation";
import { createSessionClient } from "@/lib/supabase/server";

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_PER_CLIENT = 10; // attempts from one client (IP or IPv6 /64)
const MAX_PER_ACCOUNT = 10; // attempts for one email address, from anywhere

// POST /api/admin/login   body: { email, password }
// Signs the administrator in. The session is stored in HttpOnly cookies set
// on this response (see src/lib/supabase/cookie-options.ts); later admin
// requests from the same browser send them back.
// There is no sign-up endpoint: the admin account is created by the developer.
//
// Two limits, both shared by every server instance:
// - per client: slows one attacker trying many passwords or many accounts;
// - per account: slows guessing one account's password from many addresses.
//   A successful admin sign-in clears it.
export const POST = handle("POST /api/admin/login", async (request: Request) => {
  const crossSite = checkSameOrigin(request);
  if (crossSite) return crossSite;

  const byClient = await rateLimit(loginClientKey(clientId(request)), MAX_PER_CLIENT, WINDOW_MS);
  if (!byClient.allowed) return tooMany(byClient.retryAfterSeconds);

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

  const accountKey = loginAccountKey(email);
  const byAccount = await rateLimit(accountKey, MAX_PER_ACCOUNT, WINDOW_MS);
  if (!byAccount.allowed) return tooMany(byAccount.retryAfterSeconds);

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

  await resetRateLimit(accountKey);
  return ok({
    user: { id: data.user.id, email: data.user.email },
    profile,
    session_expires_at: data.session?.expires_at ?? null,
  });
});

function tooMany(retryAfterSeconds: number) {
  return fail(
    429,
    "rate_limited",
    "Too many sign-in attempts. Please wait and try again.",
    { retry_after_seconds: retryAfterSeconds },
    { "Retry-After": String(retryAfterSeconds) },
  );
}
