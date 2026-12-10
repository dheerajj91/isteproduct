/*
  Cache tags for the public site's data (src/lib/data.ts).
  When the admin API changes something, it calls revalidateContent() with the
  tags of what changed, so visitors see the update straight away.
*/
import "server-only";

import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  areas: "areas",
  categories: "categories",
  topics: "topics",
  places: "places",
  events: "events",
  stories: "stories",
  alerts: "alerts",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Mark cached public data as out of date. { expire: 0 } means the next
 * visitor gets fresh data (not the old copy), so an editor who publishes
 * something sees it on the site immediately.
 */
export function revalidateContent(...tags: CacheTag[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
