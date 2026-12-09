import type { NextRequest } from "next/server";

import { dbError, fail, handle, isSlug, notFound, ok } from "@/lib/api/http";
import { AREA_COLUMNS, toPublicArea } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/areas/:slug: one area, e.g. /api/areas/bandra
export const GET = handle(
  "GET /api/areas/[slug]",
  async (_request: NextRequest, ctx: RouteContext<"/api/areas/[slug]">) => {
    const { slug } = await ctx.params;
    if (!isSlug(slug)) return fail(400, "invalid_request", "Area slug is not valid.");

    const supabase = createPublicClient();
    const { data, error } = await supabase.from("areas").select(AREA_COLUMNS).eq("slug", slug).maybeSingle();

    if (error) return dbError(error, "GET /api/areas/[slug]");
    if (!data) return notFound("Area");
    return ok(toPublicArea(data));
  },
);
