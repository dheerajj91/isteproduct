/*
  DATA-ACCESS LAYER (PRD 8.2)
  ---------------------------
  The ONLY place the website gets content from. Pages call these functions
  and get back the shapes in src/lib/types.ts; they never talk to the
  database themselves.

  Where the data comes from:
    - Supabase (the real database), read as an anonymous visitor, so Row
      Level Security only ever returns PUBLISHED content. Drafts and archived
      items can never leak onto the public site, even by mistake here.
    - Fixed design data in src/content/ (map positions, category taglines,
      holidays, polls).

  Caching: each function is cached ("use cache") and tagged (cacheTag). When
  an editor saves something in the CMS, the admin API calls revalidateTag()
  for that tag (see src/lib/cache-tags.ts), so the site updates right away.
  As a safety net every cache also refreshes itself at least once an hour.
*/
import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { categoryDesign, categoryGroups } from "@/content/categories";
import { holidays } from "@/content/holidays";
import { neighbourhoodDesign } from "@/content/neighbourhoods";
import { polls } from "@/content/polls";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { mediaUrl } from "@/lib/api/images";
import { createPublicClient } from "@/lib/supabase/server";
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

type ListOptions = { area?: string; category?: string };

const matches = (item: { areaSlug: string; categorySlug: string }, o: ListOptions) =>
  (!o.area || item.areaSlug === o.area) && (!o.category || item.categorySlug === o.category);

/** Stop with a clear message instead of silently showing an empty site. */
function check<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Could not load ${what} from the database: ${result.error.message}`);
  return result.data as T;
}

/* ---------- Dates (always Mumbai time) ---------- */
const MUMBAI = "Asia/Kolkata";
/** "2026-12-12T13:00:00Z" -> "2026-12-12" (the date in Mumbai). */
const mumbaiDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: MUMBAI });
/** "2026-12-12T13:00:00Z" -> "18:30" (24-hour clock in Mumbai). */
const mumbaiTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { timeZone: MUMBAI, hour: "2-digit", minute: "2-digit", hour12: false });

/** About 200 words a minute, at least 1 minute. */
const readMinutesOf = (text: string) => Math.max(1, Math.round(text.trim().split(/\s+/).filter(Boolean).length / 200));

/** A place/event can have several categories; the v29 cards show the first. */
type CategoryLinks = { category: { slug: string } | null }[] | null;
const firstCategory = (links: CategoryLinks) => links?.find((l) => l.category)?.category?.slug ?? "";

/* ---------- Neighbourhoods ---------- */
/** The areas that have a spot on the v29 map, in the editors' order. */
export async function getNeighbourhoods(): Promise<Neighbourhood[]> {
  "use cache";
  cacheTag(CACHE_TAGS.areas);
  cacheLife("hours");
  const rows = check(
    await createPublicClient()
      .from("areas")
      .select("id, name, slug, description, display_order")
      .order("display_order")
      .order("name"),
    "neighbourhoods",
  );
  return rows.flatMap((row) => {
    const design = neighbourhoodDesign[row.slug];
    if (!design) return []; // no spot on the map drawing (see src/content/neighbourhoods.ts)
    return [{ id: row.id, name: row.name, slug: row.slug, description: row.description ?? "", ...design }];
  });
}

export async function getNeighbourhood(slug: string): Promise<Neighbourhood | null> {
  return (await getNeighbourhoods()).find((n) => n.slug === slug) ?? null;
}

/* ---------- Categories ---------- */
/**
 * Categories (PRD R5), in the order they should be shown.
 *   getCategories()                                -> all of them
 *   getCategories("place")                         -> every place category (parents and children)
 *   getCategories("place", { childrenOf: "places" }) -> only the direct children of "Places"
 * Place and event categories come from the "categories" table; the "news"
 * ones are the topics of stories and alerts (the "topics" table).
 */
export async function getCategories(
  contentType?: ContentType,
  options: { childrenOf?: string } = {},
): Promise<Category[]> {
  const list = (await getAllCategories()).filter((c) => !contentType || c.contentType === contentType);
  if (!options.childrenOf) return list;
  const parent = list.find((c) => c.slug === options.childrenOf);
  return parent ? list.filter((c) => c.parentId === parent.id) : [];
}

async function getAllCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.topics);
  cacheLife("hours");
  const db = createPublicClient();
  const [categories, topics] = await Promise.all([
    db.from("categories").select("id, name, slug, category_type").order("name"),
    db.from("topics").select("id, name, slug, display_order").order("display_order").order("name"),
  ]);
  const rows: { id: string; name: string; slug: string; type: ContentType }[] = [
    ...check(categories, "categories").map((c) => ({ id: c.id, name: c.name, slug: c.slug, type: c.category_type as ContentType })),
    ...check(topics, "topics").map((t) => ({ id: t.id, name: t.name, slug: t.slug, type: "news" as const })),
  ];

  return categoryGroups.flatMap((group) => {
    const design = categoryDesign[group.contentType];
    const position = (slug: string) => {
      const i = design.findIndex(([s]) => s === slug);
      return i === -1 ? design.length : i; // unlisted ones go last (already sorted by name)
    };
    const children = rows
      .filter((r) => r.type === group.contentType)
      .sort((a, b) => position(a.slug) - position(b.slug))
      .map((r): Category => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        parentId: group.slug,
        contentType: group.contentType,
        ...design.find(([s]) => s === r.slug)?.[1],
      }));
    const parent: Category = { id: group.slug, name: group.name, slug: group.slug, parentId: null, contentType: group.contentType };
    return [parent, ...children];
  });
}

/* ---------- News (stories) ---------- */
export async function getNews(options: ListOptions = {}): Promise<NewsItem[]> {
  return (await getAllNews()).filter((n) => matches(n, options));
}

/** One news story by its slug (for /news/[slug]), or null if there's no such story. */
export async function getNewsItem(slug: string): Promise<NewsItem | null> {
  return (await getAllNews()).find((n) => n.slug === slug) ?? null;
}

/** Published stories, newest first. */
async function getAllNews(): Promise<NewsItem[]> {
  "use cache";
  cacheTag(CACHE_TAGS.stories, CACHE_TAGS.topics, CACHE_TAGS.areas);
  cacheLife("hours");
  const rows = check(
    await createPublicClient()
      .from("stories")
      .select("id, title, slug, excerpt, content, cover_image_path, published_at, area:areas(slug), topic:topics(slug)")
      .eq("status", "published") // RLS already enforces this; kept explicit.
      .order("published_at", { ascending: false }),
    "stories",
  );
  return rows.map((row) => ({
    type: "news",
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.excerpt ?? "",
    body: row.content,
    areaSlug: row.area?.slug ?? "",
    categorySlug: row.topic?.slug ?? "",
    image: mediaUrl(row.cover_image_path),
    status: "published",
    publishedAt: row.published_at ? mumbaiDate(row.published_at) : "",
    readMinutes: readMinutesOf(row.content),
  }));
}

/* ---------- Events ---------- */
/** Events sorted by the date they happen (soonest first). */
export async function getEvents(options: ListOptions = {}): Promise<EventItem[]> {
  return (await getAllEvents()).filter((e) => matches(e, options));
}

/** One event by its slug (for /events/[slug]), or null if there's no such event. */
export async function getEvent(slug: string): Promise<EventItem | null> {
  return (await getAllEvents()).find((e) => e.slug === slug) ?? null;
}

/**
 * Published events, soonest first. Events that ended more than a week ago are
 * left out; the pages also hide events past their expiry date (lib/events.ts),
 * because "today" is only known in the visitor's browser.
 */
async function getAllEvents(): Promise<EventItem[]> {
  "use cache";
  cacheTag(CACHE_TAGS.events, CACHE_TAGS.places, CACHE_TAGS.categories, CACHE_TAGS.areas);
  cacheLife("hours");
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const rows = check(
    await createPublicClient()
      .from("events")
      .select(
        "id, title, slug, description, body, start_time, end_time, ticket_url, venue_name, address, google_maps_url, image_path, created_at, " +
          "area:areas(slug), venue:places(name, address, google_maps_url), event_categories(category:categories(slug))",
      )
      .eq("status", "published")
      .or(`end_time.gte.${weekAgo},and(end_time.is.null,start_time.gte.${weekAgo})`)
      .order("start_time")
      .returns<EventRow[]>(),
    "events",
  );
  return rows.map((row) => ({
    type: "event",
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description ?? "",
    body: row.body ?? row.description ?? "",
    areaSlug: row.area?.slug ?? "",
    categorySlug: firstCategory(row.event_categories),
    image: mediaUrl(row.image_path),
    status: "published",
    publishedAt: mumbaiDate(row.created_at),
    eventDate: mumbaiDate(row.start_time),
    time: mumbaiTime(row.start_time),
    // Free-text venue first; otherwise the linked place.
    venue: row.venue_name ?? row.venue?.name ?? "",
    address: row.address ?? row.venue?.address ?? null,
    googleMapsUrl: row.google_maps_url ?? row.venue?.google_maps_url ?? null,
    bookingUrl: row.ticket_url,
    expiresAt: mumbaiDate(row.end_time ?? row.start_time),
    goingCount: 0,
  }));
}

type EventRow = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  body: string | null;
  start_time: string;
  end_time: string | null;
  ticket_url: string | null;
  venue_name: string | null;
  address: string | null;
  google_maps_url: string | null;
  image_path: string | null;
  created_at: string;
  area: { slug: string } | null;
  venue: { name: string; address: string | null; google_maps_url: string | null } | null;
  event_categories: CategoryLinks;
};

/* ---------- Places ---------- */
export async function getPlaces(options: ListOptions = {}): Promise<Place[]> {
  return (await getAllPlaces()).filter((p) => matches(p, options));
}

/** One place by its slug (for /places/[slug]), or null if there's no such place. */
export async function getPlace(slug: string): Promise<Place | null> {
  return (await getAllPlaces()).find((p) => p.slug === slug) ?? null;
}

/** Published places, A to Z. */
async function getAllPlaces(): Promise<Place[]> {
  "use cache";
  cacheTag(CACHE_TAGS.places, CACHE_TAGS.categories, CACHE_TAGS.areas);
  cacheLife("hours");
  const rows = check(
    await createPublicClient()
      .from("places")
      .select(
        "id, name, slug, description, body, address, google_maps_url, price_range, noise_level, open_late_note, " +
          "wifi, plugs, pet_friendly, step_free, image_path, created_at, area:areas(slug), place_categories(category:categories(slug))",
      )
      .eq("status", "published")
      .order("name")
      .returns<PlaceRow[]>(),
    "places",
  );
  return rows.map((row) => ({
    type: "place",
    id: row.id,
    title: row.name,
    slug: row.slug,
    description: row.description ?? "",
    body: row.body ?? row.description ?? "",
    areaSlug: row.area?.slug ?? "",
    categorySlug: firstCategory(row.place_categories),
    image: mediaUrl(row.image_path),
    status: "published",
    publishedAt: mumbaiDate(row.created_at),
    priceRange: row.price_range,
    noise: row.noise_level,
    openLateNote: row.open_late_note,
    // Unknown (null) shows no tag, exactly like "no".
    wifi: row.wifi === true,
    plugs: row.plugs === true,
    petFriendly: row.pet_friendly === true,
    stepFree: row.step_free === true,
    address: row.address,
    googleMapsUrl: row.google_maps_url,
  }));
}

type PlaceRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  body: string | null;
  address: string | null;
  google_maps_url: string | null;
  price_range: Place["priceRange"];
  noise_level: Place["noise"];
  open_late_note: string | null;
  wifi: boolean | null;
  plugs: boolean | null;
  pet_friendly: boolean | null;
  step_free: boolean | null;
  image_path: string | null;
  created_at: string;
  area: { slug: string } | null;
  place_categories: CategoryLinks;
};

/* ---------- Search (PRD R9) ---------- */
/**
 * Find published news, events and/or places whose title or description
 * contains ALL the words typed (any order, upper/lower case doesn't matter).
 *   searchContent("chai bandra")        -> everything matching
 *   searchContent("chai", "place")      -> only places
 * Returns just the type and id of each match; the page already has the items.
 * Searches the cached published lists, so it never sees drafts.
 */
export async function searchContent(
  query: string,
  type?: ContentType,
): Promise<{ type: ContentType; id: string }[]> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const [news, events, places] = await Promise.all([
    !type || type === "news" ? getAllNews() : [],
    !type || type === "event" ? getAllEvents() : [],
    !type || type === "place" ? getAllPlaces() : [],
  ]);
  return [...news, ...events, ...places]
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
  return holidays
    .filter((h) => !options.kind || h.kind === options.kind)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Polls ---------- */
/** All poll questions. The page shows one per day (see pollForDay in browser-data.ts). */
export async function getPolls(): Promise<Poll[]> {
  return polls;
}

/* ---------- City alerts / local updates ---------- */
/** Alerts, newest first. Optional filters: area and topic (a news category slug).
    Hiding ones past their validUntil date happens in the browser, because
    pages are built ahead of time and "today" is only known when you visit.
    The database also stops returning an alert once it has expired. */
export async function getAlerts(options: { area?: string; topic?: string } = {}): Promise<Alert[]> {
  return (await getAllAlerts()).filter(
    (a) => (!options.area || a.areaSlug === options.area) && (!options.topic || a.topic === options.topic),
  );
}

/** An alert without an end date stays up until an editor unpublishes it. */
const NO_END_DATE = "9999-12-31";

async function getAllAlerts(): Promise<Alert[]> {
  "use cache";
  cacheTag(CACHE_TAGS.alerts, CACHE_TAGS.topics, CACHE_TAGS.areas);
  cacheLife("hours");
  const rows = check(
    await createPublicClient()
      .from("alerts")
      .select("id, title, message, expires_at, created_at, area:areas(slug), topic:topics(slug)")
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    "alerts",
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    message: row.message,
    areaSlug: row.area?.slug ?? null,
    validFrom: mumbaiDate(row.created_at),
    validUntil: row.expires_at ? mumbaiDate(row.expires_at) : NO_END_DATE,
    topic: row.topic?.slug ?? "",
  }));
}
