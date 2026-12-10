import type { NextRequest } from "next/server";

import {
  dbError,
  handle,
  likePattern,
  ok,
  pageMeta,
  ParamError,
  readBooleanParam,
  readDateParam,
  readPagination,
  readSearchParam,
  readSlugParam,
} from "@/lib/api/http";
import {
  areaIdFromSlug,
  categoryIdFromSlug,
  EVENT_LIST_COLUMNS,
  toPublicEvent,
} from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/events?area=&category=&q=&from=&to=&include_past=&page=&limit=
// Published events only, soonest first. Events that have already finished are
// hidden unless include_past=true.
export const GET = handle("GET /api/events", async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const page = readPagination(params);
  const areaSlug = readSlugParam(params, "area");
  const categorySlug = readSlugParam(params, "category");
  const q = readSearchParam(params);
  const from = readDateParam(params, "from");
  const to = readDateParam(params, "to");
  const includePast = readBooleanParam(params, "include_past");
  if (from && to && from > to) throw new ParamError("to", '"to" must be after "from".');

  const supabase = createPublicClient();
  let query = supabase
    .from("events")
    .select(EVENT_LIST_COLUMNS, { count: "exact" })
    .eq("status", "published"); // RLS already enforces this; kept explicit.

  if (!includePast) {
    // Not finished yet: ends in the future, or (no end time) starts in the future.
    const now = `"${new Date().toISOString()}"`;
    query = query.or(`end_time.gte.${now},and(end_time.is.null,start_time.gte.${now})`);
  }
  if (from) query = query.gte("start_time", from);
  if (to) query = query.lte("start_time", to);
  if (areaSlug) query = query.eq("area_id", await areaIdFromSlug(supabase, areaSlug));
  if (categorySlug) {
    // Same technique as /api/places: filter the helper embed, then drop
    // events whose helper embed is empty.
    const categoryId = await categoryIdFromSlug(supabase, categorySlug, "event");
    query = query.eq("cat_filter.category_id", categoryId).not("cat_filter", "is", null);
  }
  if (q) {
    const p = likePattern(q);
    query = query.or(`title.ilike.${p},description.ilike.${p}`);
  }

  const { data, error, count } = await query
    .order("start_time", { ascending: true })
    .order("id", { ascending: true })
    .range(page.from, page.to);

  if (error) return dbError(error, "GET /api/events");
  return ok(data.map((row) => toPublicEvent(row)), { meta: pageMeta(page, count) });
});
