// Load the FICTIONAL v29 demo content into the LOCAL database, or remove it.
//
//   npm run demo:load               add/update the demo items as DRAFTS (not visible on the site)
//   npm run demo:load -- --publish  add/update them as PUBLISHED (visible on your local site)
//   npm run demo:remove             delete every demo item again
//
// Safety:
//   - Refuses to run unless NEXT_PUBLIC_SUPABASE_URL points at this computer
//     (127.0.0.1 / localhost). It can never write to a hosted database.
//   - Every demo item's slug starts with "demo-", so demo content is easy to
//     spot in the CMS and is the only thing --remove deletes.
//   - Uses the service role key from .env.local (read only, never changed).
//   - Areas, categories, topics, the admin account and real content are never
//     touched.
// The content (scripts/demo-content/demo-content.json) is made up: no real
// businesses, prices or events.

import { readFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

const PREFIX = "demo-";
const args = new Set(process.argv.slice(2));
const publish = args.has("--publish");
const remove = args.has("--remove");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (run with --env-file=.env.local).");
  process.exit(1);
}
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  console.error(`Refusing to run: ${new URL(url).hostname} is not a local database. Demo content is for local use only.`);
  process.exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

/** Stop on any database error, with a readable message. */
function must({ data, error }, what) {
  if (error) {
    console.error(`Failed to ${what}: ${error.message}`);
    process.exit(1);
  }
  return data;
}

if (remove) {
  // Events first (they may point at demo places).
  for (const table of ["events", "alerts", "stories", "places"]) {
    const column = table === "alerts" ? "title" : "slug";
    const pattern = table === "alerts" ? "[Demo] %" : `${PREFIX}%`;
    const rows = must(await db.from(table).delete().like(column, pattern).select("id"), `remove demo ${table}`);
    console.log(`Removed ${rows.length} demo ${table}.`);
  }
  process.exit(0);
}

const demo = JSON.parse(readFileSync(new URL("./demo-content/demo-content.json", import.meta.url), "utf8"));
const status = publish ? "published" : "draft";

// Look-up tables: slug -> id.
const idsBySlug = (rows) => Object.fromEntries(rows.map((r) => [r.slug, r.id]));
const areas = idsBySlug(must(await db.from("areas").select("id, slug"), "read areas"));
const categories = idsBySlug(must(await db.from("categories").select("id, slug"), "read categories"));
const topics = idsBySlug(must(await db.from("topics").select("id, slug"), "read topics"));
const need = (map, slug, kind) => {
  if (!map[slug]) {
    console.error(`Unknown ${kind} "${slug}". Run the migrations and supabase/seed.sql first.`);
    process.exit(1);
  }
  return map[slug];
};

// Demo dates move along with today, so the demo always has upcoming events:
// the earliest demo event becomes tomorrow, the rest keep their spacing.
const DAY = 864e5;
const dayOf = (iso) => Date.parse(`${iso}T00:00:00Z`);
const firstEvent = Math.min(...demo.events.map((e) => dayOf(e.eventDate)));
const todayUtc = Math.floor(Date.now() / DAY) * DAY;
const shift = todayUtc + DAY - firstEvent;
const shifted = (iso) => new Date(dayOf(iso) + shift).toISOString().slice(0, 10);
/** "2026-12-12" + "18:30" (Mumbai time) -> ISO timestamp. */
const mumbai = (date, time) => new Date(`${date}T${time}:00+05:30`).toISOString();

/* Places ------------------------------------------------------------------- */
for (const p of demo.places) {
  const values = {
    slug: PREFIX + p.slug,
    name: p.title,
    description: p.description,
    body: p.body,
    area_id: need(areas, p.areaSlug, "area"),
    address: null, // fictional places have no street address
    google_maps_url: p.address, // the v29 samples kept a Maps search link here
    price_range: p.priceRange,
    noise_level: p.noise,
    open_late_note: p.openLateNote,
    wifi: p.wifi,
    plugs: p.plugs,
    pet_friendly: p.petFriendly,
    step_free: p.stepFree,
    status,
  };
  const row = must(await db.from("places").upsert(values, { onConflict: "slug" }).select("id").single(), `save place ${p.slug}`);
  must(await db.from("place_categories").delete().eq("place_id", row.id), "reset place categories");
  must(
    await db.from("place_categories").insert({ place_id: row.id, category_id: need(categories, p.categorySlug, "category") }),
    `tag place ${p.slug}`,
  );
}
console.log(`Saved ${demo.places.length} demo places (${status}).`);

/* Events ------------------------------------------------------------------- */
for (const e of demo.events) {
  const date = shifted(e.eventDate);
  const endDate = shifted(e.expiresAt);
  const values = {
    slug: PREFIX + e.slug,
    title: e.title,
    description: e.description,
    body: e.body,
    area_id: need(areas, e.areaSlug, "area"),
    venue_name: e.venue,
    start_time: mumbai(date, e.time),
    end_time: mumbai(endDate, "23:59") > mumbai(date, e.time) ? mumbai(endDate, "23:59") : null,
    ticket_url: e.bookingUrl,
    status,
  };
  const row = must(await db.from("events").upsert(values, { onConflict: "slug" }).select("id").single(), `save event ${e.slug}`);
  must(await db.from("event_categories").delete().eq("event_id", row.id), "reset event categories");
  must(
    await db.from("event_categories").insert({ event_id: row.id, category_id: need(categories, e.categorySlug, "category") }),
    `tag event ${e.slug}`,
  );
}
console.log(`Saved ${demo.events.length} demo events (${status}), starting tomorrow.`);

/* Stories ------------------------------------------------------------------ */
for (const s of demo.stories) {
  const values = {
    slug: PREFIX + s.slug,
    title: s.title,
    excerpt: s.description,
    content: s.body,
    area_id: s.areaSlug ? need(areas, s.areaSlug, "area") : null,
    topic_id: need(topics, s.categorySlug, "topic"),
    status,
    published_at: publish ? mumbai(s.publishedAt, "09:00") : null,
  };
  must(await db.from("stories").upsert(values, { onConflict: "slug" }), `save story ${s.slug}`);
}
console.log(`Saved ${demo.stories.length} demo stories (${status}).`);

/* Alerts (no slug: marked with "[Demo] " in the title) ---------------------- */
must(await db.from("alerts").delete().like("title", "[Demo] %"), "replace demo alerts");
const alerts = demo.alerts.map((a) => ({
  title: `[Demo] ${a.title}`.slice(0, 160),
  message: a.message,
  area_id: a.areaSlug ? need(areas, a.areaSlug, "area") : null,
  topic_id: need(topics, a.topic, "topic"),
  expires_at: new Date(Date.now() + 14 * DAY).toISOString(), // shown for two weeks from now
  status,
}));
must(await db.from("alerts").insert(alerts), "save demo alerts");
console.log(`Saved ${alerts.length} demo alerts (${status}).`);

if (!publish) console.log("Demo content is in DRAFT: visible in the CMS only. Add --publish to show it on your local site.");
