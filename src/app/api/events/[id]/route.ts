import type { NextRequest } from "next/server";

import { dbError, fail, handle, isSlug, isUuid, notFound, ok } from "@/lib/api/http";
import { EVENT_COLUMNS, toPublicEvent } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/events/:id: one published event (past ones too). Accepts uuid or slug.
// "venue" is null when the event has no venue or the venue is not published.
export const GET = handle(
  "GET /api/events/[id]",
  async (_request: NextRequest, ctx: RouteContext<"/api/events/[id]">) => {
    const { id } = await ctx.params;
    const column = isUuid(id) ? "id" : isSlug(id) ? "slug" : null;
    if (!column) return fail(400, "invalid_request", "Use an event id (uuid) or slug.");

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_COLUMNS)
      .eq(column, id)
      .eq("status", "published")
      .maybeSingle();

    if (error) return dbError(error, "GET /api/events/[id]");
    if (!data) return notFound("Event");
    return ok(toPublicEvent(data));
  },
);
