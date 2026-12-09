import type { NextRequest } from "next/server";

import {
  dbError,
  handle,
  likePattern,
  ok,
  pageMeta,
  readPagination,
  readSearchParam,
  readSlugParam,
} from "@/lib/api/http";
import { areaIdFromSlug, STORY_LIST_COLUMNS, toPublicStory } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/stories?area=&q=&page=&limit=
// Published stories, newest first. The list leaves out the full "content";
// fetch GET /api/stories/:slug for it.
export const GET = handle("GET /api/stories", async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const page = readPagination(params);
  const areaSlug = readSlugParam(params, "area");
  const q = readSearchParam(params);

  const supabase = createPublicClient();
  let query = supabase
    .from("stories")
    .select(STORY_LIST_COLUMNS, { count: "exact" })
    .eq("status", "published"); // RLS already enforces this; kept explicit.

  if (areaSlug) query = query.eq("area_id", await areaIdFromSlug(supabase, areaSlug));
  if (q) {
    const p = likePattern(q);
    query = query.or(`title.ilike.${p},excerpt.ilike.${p}`);
  }

  const { data, error, count } = await query
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .range(page.from, page.to);

  if (error) return dbError(error, "GET /api/stories");
  return ok(data.map(toPublicStory), { meta: pageMeta(page, count) });
});
