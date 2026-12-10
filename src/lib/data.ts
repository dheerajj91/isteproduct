/*
  DATA-ACCESS LAYER (PRD 8.2)
  ---------------------------
  The ONLY place the website gets content from.
  Right now it reads the dummy data. When the database (Supabase) is ready,
  we rewrite the inside of these functions to query it, and every page
  keeps working unchanged.

  The functions are "async" (they return a Promise) because real database
  calls take time. Use them like this in a page:
      const events = await getEvents();
*/
import * as dummy from "@/data/dummy";
import type {
  Alert,
  Category,
  ContentType,
  EventItem,
  Holiday,
  Neighbourhood,
  NewsItem,
  Place,
  Poll,
} from "@/lib/types";

/** Visitors only ever see published content (never drafts or archived). */
const published = <T extends { status: string }>(items: T[]) =>
  items.filter((item) => item.status === "published");

/** Newest first, by publication date. */
const newestFirst = <T extends { publishedAt: string }>(items: T[]) =>
  [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

type ListOptions = { area?: string; category?: string };

const matches = (item: { areaSlug: string; categorySlug: string }, o: ListOptions) =>
  (!o.area || item.areaSlug === o.area) && (!o.category || item.categorySlug === o.category);

/* ---------- Neighbourhoods ---------- */
export async function getNeighbourhoods(): Promise<Neighbourhood[]> {
  return dummy.neighbourhoods;
}

export async function getNeighbourhood(slug: string): Promise<Neighbourhood | null> {
  return dummy.neighbourhoods.find((n) => n.slug === slug) ?? null;
}

/* ---------- Categories ---------- */
/** All categories, or only those for one content type (e.g. "event"). */
/**
 * Categories (PRD R5), in the order they should be shown.
 *   getCategories()                                -> all of them
 *   getCategories("place")                         -> every place category (parents and children)
 *   getCategories("place", { childrenOf: "places" }) -> only the direct children of "Places"
 */
export async function getCategories(
  contentType?: ContentType,
  options: { childrenOf?: string } = {},
): Promise<Category[]> {
  const list = dummy.categories.filter((c) => !contentType || c.contentType === contentType);
  if (!options.childrenOf) return list;
  const parent = list.find((c) => c.slug === options.childrenOf);
  return parent ? list.filter((c) => c.parentId === parent.id) : [];
}

/* ---------- News ---------- */
export async function getNews(options: ListOptions = {}): Promise<NewsItem[]> {
  return newestFirst(published(dummy.news)).filter((n) => matches(n, options));
}

/** One news story by its slug (for /news/[slug]), or null if there's no such story. */
export async function getNewsItem(slug: string): Promise<NewsItem | null> {
  return published(dummy.news).find((n) => n.slug === slug) ?? null;
}

/* ---------- Events ---------- */
/** Events sorted by the date they happen (soonest first). */
export async function getEvents(options: ListOptions = {}): Promise<EventItem[]> {
  return published(dummy.events)
    .filter((e) => matches(e, options))
    .sort((a, b) => (a.eventDate + a.time).localeCompare(b.eventDate + b.time));
}

/** One event by its slug (for /events/[slug]), or null if there's no such event. */
export async function getEvent(slug: string): Promise<EventItem | null> {
  return published(dummy.events).find((e) => e.slug === slug) ?? null;
}

/* ---------- Places ---------- */
export async function getPlaces(options: ListOptions = {}): Promise<Place[]> {
  return published(dummy.places).filter((p) => matches(p, options));
}

/** One place by its slug (for /places/[slug]), or null if there's no such place. */
export async function getPlace(slug: string): Promise<Place | null> {
  return published(dummy.places).find((p) => p.slug === slug) ?? null;
}

/* ---------- Search (PRD R9) ---------- */
/**
 * Find published news, events and/or places whose title or description
 * contains ALL the words typed (any order, upper/lower case doesn't matter).
 *   searchContent("chai bandra")        -> everything matching
 *   searchContent("chai", "place")      -> only places
 * Returns just the type and id of each match; the page already has the items.
 * Later this becomes one database search query; nothing else changes.
 */
export async function searchContent(
  query: string,
  type?: ContentType,
): Promise<{ type: ContentType; id: string }[]> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const all = [
    ...published(dummy.news),
    ...published(dummy.events),
    ...published(dummy.places),
  ];
  return all
    .filter((item) => !type || item.type === type)
    .filter((item) => {
      const text = `${item.title} ${item.description}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .map((item) => ({ type: item.type, id: item.id }));
}

/* ---------- Holidays and city days (Calendar page) ---------- */
/** Public holidays and city days, earliest first.
    Optional filter: kind ("holiday" or "city"). */
export async function getHolidays(options: { kind?: Holiday["kind"] } = {}): Promise<Holiday[]> {
  return dummy.holidays
    .filter((h) => !options.kind || h.kind === options.kind)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Polls ---------- */
/** All poll questions. The page shows one per day (see pollForDay in browser-data.ts). */
export async function getPolls(): Promise<Poll[]> {
  return dummy.polls;
}

/* ---------- City alerts / local updates ---------- */
/** Alerts, newest first. Optional filters: area and topic (a news category slug).
    Hiding ones past their validUntil date happens in the browser, because
    pages are built ahead of time and "today" is only known when you visit. */
export async function getAlerts(options: { area?: string; topic?: string } = {}): Promise<Alert[]> {
  return [...dummy.alerts]
    .filter((a) => (!options.area || a.areaSlug === options.area) && (!options.topic || a.topic === options.topic))
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom));
}
