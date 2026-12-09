import { dbError, fail, handle, ok, readJsonBody } from "@/lib/api/http";
import { clientId, rateLimit } from "@/lib/api/rate-limit";
import { enquiryClientKey } from "@/lib/api/rate-limit-keys";
import { validateEnquiry } from "@/lib/api/validation";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// POST /api/enquiries   body: { name, email, phone }
//
// Visitors cannot write to the database themselves (no grant, RLS). This
// handler validates the input, applies a per-client rate limit (shared by all
// server instances, see src/lib/api/rate-limit.ts), then inserts with the
// server-only service role. Nothing about stored enquiries is ever returned.
// Reading them is admin-only: GET /api/admin/enquiries.
export const POST = handle("POST /api/enquiries", async (request: Request) => {
  const limit = await rateLimit(enquiryClientKey(clientId(request)), MAX_PER_WINDOW, WINDOW_MS);
  if (!limit.allowed) {
    return fail(
      429,
      "rate_limited",
      "Too many enquiries from this connection. Please try again later.",
      { retry_after_seconds: limit.retryAfterSeconds },
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  const body = await readJsonBody(request, 4 * 1024);
  if (body instanceof Response) return body;

  // Honeypot: a hidden "website" field real visitors leave empty. Bots that
  // fill it get a normal-looking success, but nothing is stored.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return ok({ received: true }, { status: 201 });
  }

  const { value, errors } = validateEnquiry(body);
  if (!value) return fail(400, "validation_failed", "Please correct the highlighted fields.", { fields: errors });

  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("enquiries").insert(value);
  if (error) return dbError(error, "POST /api/enquiries");

  return ok({ received: true }, { status: 201 });
});
