import type { NextRequest } from "next/server";

import { dbError, fail, handle, isSlug, isUuid, notFound, ok } from "@/lib/api/http";
import { PLACE_COLUMNS, toPublicPlace } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/places/:id: one published place. Accepts the uuid or the slug.
export const GET = handle(
  "GET /api/places/[id]",
  async (_request: NextRequest, ctx: RouteContext<"/api/places/[id]">) => {
    const { id } = await ctx.params;
    const column = isUuid(id) ? "id" : isSlug(id) ? "slug" : null;
    if (!column) return fail(400, "invalid_request", "Use a place id (uuid) or slug.");

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("places")
      .select(PLACE_COLUMNS)
      .eq(column, id)
      .eq("status", "published")
      .maybeSingle();

    if (error) return dbError(error, "GET /api/places/[id]");
    if (!data) return notFound("Place");
    return ok(toPublicPlace(data));
  },
);
