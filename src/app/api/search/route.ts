import type { NextRequest } from "next/server";

import { dbError, handle, likePattern, ok, ParamError, readSearchParam } from "@/lib/api/http";
import {
  AREA_COLUMNS,
  EVENT_COLUMNS,
  PLACE_COLUMNS,
  STORY_LIST_COLUMNS,
  toPublicArea,
  toPublicEvent,
  toPublicPlace,
  toPublicStory,
} from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

const TYPES = ["areas", "places", "events", "stories"] as const;
type SearchType = (typeof TYPES)[number];

// GET /api/search?q=&type=&limit=
// Searches published areas, places, events and stories by text (case-insensitive).
// Returns up to `limit` (default 5, max 20) results per type.
export const GET = handle("GET /api/search", async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const q = readSearchParam(params, "q", 2)!;

  const typeParam = params.get("type");
  if (typeParam !== null && !TYPES.includes(typeParam as SearchType)) {
    throw new ParamError("type", `"type" must be one of: ${TYPES.join(", ")}.`);
  }
  const want = (t: SearchType) => typeParam === null || typeParam === t;

  const limitRaw = params.get("limit") ?? "5";
  if (!/^\d+$/.test(limitRaw) || Number(limitRaw) < 1 || Number(limitRaw) > 20) {
    throw new ParamError("limit", '"limit" must be a whole number between 1 and 20.');
  }
  const limit = Number(limitRaw);

  const supabase = createPublicClient();
  const p = likePattern(q);

  // The four searches run in parallel. Each one only sees published rows (RLS).
  const [areas, places, events, stories] = await Promise.all([
    want("areas")
      ? supabase
          .from("areas")
          .select(AREA_COLUMNS)
          .or(`name.ilike.${p},description.ilike.${p}`)
          .order("display_order")
          .limit(limit)
      : null,
    want("places")
      ? supabase
          .from("places")
          .select(PLACE_COLUMNS)
          .eq("status", "published")
          .or(`name.ilike.${p},description.ilike.${p},address.ilike.${p}`)
          .order("name")
          .limit(limit)
      : null,
    want("events")
      ? supabase
          .from("events")
          .select(EVENT_COLUMNS)
          .eq("status", "published")
          .or(`title.ilike.${p},description.ilike.${p}`)
          .order("start_time", { ascending: false })
          .limit(limit)
      : null,
    want("stories")
      ? supabase
          .from("stories")
          .select(STORY_LIST_COLUMNS)
          .eq("status", "published")
          .or(`title.ilike.${p},excerpt.ilike.${p},content.ilike.${p}`)
          .order("published_at", { ascending: false })
          .limit(limit)
      : null,
  ]);

  for (const result of [areas, places, events, stories]) {
    if (result?.error) return dbError(result.error, "GET /api/search");
  }

  return ok(
    {
      areas: areas?.data?.map(toPublicArea) ?? [],
      places: places?.data?.map(toPublicPlace) ?? [],
      events: events?.data?.map(toPublicEvent) ?? [],
      stories: stories?.data?.map(toPublicStory) ?? [],
    },
    { meta: { q, limit } },
  );
});
