"use server";
/*
  SEARCH, server side.
  "use server" means: this code only ever runs on the server. When the
  search box (in the browser) calls findMatchingIds(), Next.js sends the
  words to the server, runs this function, and sends the answer back.
  So the browser never downloads the whole content list to search it,
  and later the real database search plugs in here via searchContent().
*/
import { searchContent } from "@/lib/data";
import type { ContentType } from "@/lib/types";

const TYPES: ContentType[] = ["news", "event", "place"];

/** Ids of the items of one type whose title/description match the words. */
export async function findMatchingIds(query: string, type: ContentType): Promise<string[]> {
  // Anything can be sent to a server function, so check the inputs first.
  if (typeof query !== "string" || !TYPES.includes(type)) return [];
  const results = await searchContent(query.slice(0, 100), type);
  return results.map((r) => r.id);
}
