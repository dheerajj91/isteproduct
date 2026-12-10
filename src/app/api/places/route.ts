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
import {
  areaIdFromSlug,
  categoryIdFromSlug,
  PLACE_LIST_COLUMNS,
  toPublicPlace,
} from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/places?area=&category=&q=&page=&limit=
// Published places only, sorted by name.
export const GET = handle("GET /api/places", async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const page = readPagination(params);
  const areaSlug = readSlugParam(params, "area");
  const categorySlug = readSlugParam(params, "category");
  const q = readSearchParam(params);

  const supabase = createPublicClient();

  let query = supabase
    .from("places")
    .select(PLACE_LIST_COLUMNS, { count: "exact" })
    .eq("status", "published"); // RLS already enforces this; kept explicit.

  if (areaSlug) query = query.eq("area_id", await areaIdFromSlug(supabase, areaSlug));
  if (categorySlug) {
    // Keep only the chosen category inside "cat_filter", then keep only the
    // places where "cat_filter" is not empty. The normal "categories" list in
    // the response is unaffected.
    const categoryId = await categoryIdFromSlug(supabase, categorySlug, "place");
    query = query.eq("cat_filter.category_id", categoryId).not("cat_filter", "is", null);
  }
  if (q) {
    const p = likePattern(q);
    query = query.or(`name.ilike.${p},description.ilike.${p},address.ilike.${p}`);
  }

  const { data, error, count } = await query
    .order("name", { ascending: true })
    .order("id", { ascending: true })
    .range(page.from, page.to);

  if (error) return dbError(error, "GET /api/places");
  return ok(data.map((row) => toPublicPlace(row)), { meta: pageMeta(page, count) });
});
