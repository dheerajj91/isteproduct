import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/api/admin-auth";
import { dbError, handle, ok, pageMeta, ParamError, readPagination } from "@/lib/api/http";
import { ENQUIRY_STATUSES } from "@/lib/api/validation";

// GET /api/admin/enquiries?status=&page=&limit=   (admin only)
// Enquiries and suggestions from the "Spot something?" form, newest first.
// Read through the admin's own session: RLS ("Admin can read enquiries")
// decides, not the service role. status: new, in_review or closed.
export const GET = handle("GET /api/admin/enquiries", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const params = request.nextUrl.searchParams;
  const page = readPagination(params, 50, 100);
  const status = params.get("status");

  let query = auth.supabase
    .from("enquiries")
    .select(
      "id, name, email, phone, enquiry_type, subject, message, links, event_date, event_time, status, created_at, updated_at, area:areas(id, name, slug)",
      { count: "exact" },
    );
  if (status !== null) {
    if (!ENQUIRY_STATUSES.includes(status as (typeof ENQUIRY_STATUSES)[number])) {
      throw new ParamError("status", '"status" must be new, in_review or closed.');
    }
    query = query.eq("status", status as (typeof ENQUIRY_STATUSES)[number]);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .range(page.from, page.to);

  if (error) return dbError(error, "GET /api/admin/enquiries");
  return ok(data, { meta: pageMeta(page, count) });
});
