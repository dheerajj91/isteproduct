import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/api/admin-auth";
import { dbError, fail, handle, isUuid, notFound, ok, ParamError, readJsonBody } from "@/lib/api/http";
import { ENQUIRY_STATUSES } from "@/lib/api/validation";

// PATCH /api/admin/enquiries/:id   body: { "status": "new" | "in_review" | "closed" }   (admin only)
// Editors move an enquiry through their review. Only the status can change:
// the visitor's own words are never edited (the database only grants
// UPDATE on the status column, 005_v29_content_fields.sql).
// Reviewing a suggestion never creates content; the editor does that
// separately in the CMS if they decide to feature it.
export const PATCH = handle(
  "PATCH /api/admin/enquiries/[id]",
  async (request: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;

    const { id } = await ctx.params;
    if (!isUuid(id)) throw new ParamError("id", "The id in the URL is not valid.");

    const body = await readJsonBody(request, 1024);
    if (body instanceof Response) return body;
    const extra = Object.keys(body).filter((k) => k !== "status");
    const status = body.status;
    if (extra.length > 0 || !ENQUIRY_STATUSES.includes(status as (typeof ENQUIRY_STATUSES)[number])) {
      return fail(400, "validation_failed", "Please correct the highlighted fields.", {
        fields: {
          ...Object.fromEntries(extra.map((k) => [k, "Only the status of an enquiry can be changed."])),
          ...(ENQUIRY_STATUSES.includes(status as (typeof ENQUIRY_STATUSES)[number])
            ? {}
            : { status: "status must be new, in_review or closed." }),
        },
      });
    }

    const { data, error } = await auth.supabase
      .from("enquiries")
      .update({ status: status as (typeof ENQUIRY_STATUSES)[number] })
      .eq("id", id.toLowerCase())
      .select("id, status, updated_at")
      .maybeSingle();
    if (error) return dbError(error, "PATCH /api/admin/enquiries/[id]");
    if (!data) return notFound("Enquiry");
    return ok(data);
  },
);
