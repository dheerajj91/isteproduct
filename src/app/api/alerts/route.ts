import type { NextRequest } from "next/server";

import { dbError, handle, ok, readSlugParam } from "@/lib/api/http";
import { ALERT_COLUMNS, areaIdFromSlug } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/alerts?area=
// Live alerts: published and not expired. Most severe first, then newest.
// With ?area=, returns that area's alerts plus city-wide ones (area = null).
export const GET = handle("GET /api/alerts", async (request: NextRequest) => {
  const areaSlug = readSlugParam(request.nextUrl.searchParams, "area");
  const supabase = createPublicClient();
  const now = `"${new Date().toISOString()}"`;

  // RLS already hides drafts and expired alerts; the filters repeat it explicitly.
  let query = supabase
    .from("alerts")
    .select(ALERT_COLUMNS)
    .eq("status", "published")
    .or(`expires_at.is.null,expires_at.gt.${now}`);

  if (areaSlug) {
    const areaId = await areaIdFromSlug(supabase, areaSlug);
    // A second .or() is combined with the first using AND.
    query = query.or(`area_id.is.null,area_id.eq.${areaId}`);
  }

  const { data, error } = await query
    .order("severity", { ascending: false }) // critical > warning > info
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return dbError(error, "GET /api/alerts");
  return ok(data);
});
