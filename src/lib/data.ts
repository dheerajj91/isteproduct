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
  Neighbourhood,
  NewsItem,
  Place,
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
export async function getCategories(contentType?: ContentType): Promise<Category[]> {
  return dummy.categories.filter((c) => !contentType || c.contentType === contentType);
}

/* ---------- News ---------- */
export async function getNews(options: ListOptions = {}): Promise<NewsItem[]> {
  return newestFirst(published(dummy.news)).filter((n) => matches(n, options));
}

/* ---------- Events ---------- */
/** Events sorted by the date they happen (soonest first). */
export async function getEvents(options: ListOptions = {}): Promise<EventItem[]> {
  return published(dummy.events)
    .filter((e) => matches(e, options))
    .sort((a, b) => (a.eventDate + a.time).localeCompare(b.eventDate + b.time));
}

/* ---------- Places ---------- */
export async function getPlaces(options: ListOptions = {}): Promise<Place[]> {
  return published(dummy.places).filter((p) => matches(p, options));
}

/* ---------- City alerts ---------- */
export async function getAlerts(): Promise<Alert[]> {
  return dummy.alerts;
}
