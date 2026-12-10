import { dbError, fail, handle, ok, readJsonBody } from "@/lib/api/http";
import { clientId, rateLimit } from "@/lib/api/rate-limit";
import { enquiryClientKey } from "@/lib/api/rate-limit-keys";
import { validateEnquiry } from "@/lib/api/validation";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// POST /api/enquiries
//   body: { name, email, phone?, type?, subject?, message?, links?, area?, event_date?, event_time? }
//
// Used by the "Spot something?" form (/submit). A visitor can only SUGGEST a
// place, event or story: it is stored as an enquiry for the editors, and
// never creates or publishes any content.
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

  // 16 KB: room for a 2000-character message and 3 long links.
  const body = await readJsonBody(request, 16 * 1024);
  if (body instanceof Response) return body;

  // Honeypot: a hidden "website" field real visitors leave empty. Bots that
  // fill it get a normal-looking success, but nothing is stored.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return ok({ received: true }, { status: 201 });
  }

  const { value, errors } = validateEnquiry(body);
  if (!value) return fail(400, "validation_failed", "Please correct the highlighted fields.", { fields: errors });

  const supabase = createServiceRoleClient();

  // The form sends a neighbourhood slug; store its id.
  const { area_slug, ...fields } = value;
  let area_id: string | null = null;
  if (area_slug) {
    const area = await supabase.from("areas").select("id").eq("slug", area_slug).maybeSingle();
    if (area.error) return dbError(area.error, "POST /api/enquiries");
    if (!area.data) {
      return fail(400, "validation_failed", "Please correct the highlighted fields.", {
        fields: { area: "Unknown neighbourhood." },
      });
    }
    area_id = area.data.id;
  }

  const { error } = await supabase.from("enquiries").insert({ ...fields, area_id });
  if (error) return dbError(error, "POST /api/enquiries");

  return ok({ received: true }, { status: 201 });
});
