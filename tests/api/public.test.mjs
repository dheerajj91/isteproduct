// Public API: visibility of published vs draft/archived content, filters,
// pagination, search and invalid parameters.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { adminBrowser, Browser, cleanup, days, removeContentFixtures, TEST_PREFIX, uid } from "./helpers.mjs";

const visitor = new Browser();
const run = uid();
const P = `${TEST_PREFIX}${run}`; // unique prefix for this run's slugs
const fx = {}; // fixtures created through the admin API

async function create(admin, resource, body) {
  const res = await admin.post(`/api/admin/${resource}`, body);
  assert.equal(res.status, 201, `create ${resource}: ${JSON.stringify(res.body)}`);
  return res.body.data;
}

before(async () => {
  await removeContentFixtures();
  const admin = await adminBrowser();
  const areas = (await visitor.get("/api/areas")).body.data;
  fx.bandra = areas.find((a) => a.slug === "bandra");
  fx.colaba = areas.find((a) => a.slug === "colaba");

  fx.cafe = await create(admin, "categories", { name: `${P} cafe`, slug: `${P}-cafe`, category_type: "place" });
  fx.gig = await create(admin, "categories", { name: `${P} gig`, slug: `${P}-gig`, category_type: "event" });

  const place = (slug, status, area, cats = []) =>
    create(admin, "places", {
      name: `${P} ${slug} place`,
      slug: `${P}-${slug}`,
      area_id: area.id,
      description: `Searchable ${P}`,
      status,
      category_ids: cats,
    });
  fx.pubPlace = await place("pub", "published", fx.bandra, [fx.cafe.id]);
  fx.pubPlace2 = await place("pub2", "published", fx.colaba);
  fx.draftPlace = await place("draft", "draft", fx.bandra, [fx.cafe.id]);
  fx.archPlace = await place("arch", "archived", fx.bandra);

  const event = (slug, status, start, extra = {}) =>
    create(admin, "events", {
      title: `${P} ${slug} event`,
      slug: `${P}-ev-${slug}`,
      start_time: start,
      status,
      ...extra,
    });
  fx.upcoming = await event("upcoming", "published", days(3), {
    area_id: fx.bandra.id,
    venue_id: fx.pubPlace.id,
    category_ids: [fx.gig.id],
  });
  fx.past = await event("past", "published", days(-10), { end_time: days(-9) });
  fx.draftEvent = await event("draft", "draft", days(5));
  fx.venueHidden = await event("venue-hidden", "published", days(20), { venue_id: fx.draftPlace.id });

  fx.pubStory = await create(admin, "stories", {
    title: `${P} published story`,
    slug: `${P}-story-pub`,
    excerpt: "Short",
    content: "# Hello",
    status: "published",
  });
  fx.draftStory = await create(admin, "stories", { title: `${P} draft story`, slug: `${P}-story-draft` });

  const alert = (title, extra) => create(admin, "alerts", { title: `${P} ${title}`, message: "Msg", ...extra });
  fx.liveAlert = await alert("live", { status: "published", expires_at: days(1) });
  fx.bandraAlert = await alert("bandra", { status: "published", area_id: fx.bandra.id, severity: "critical" });
  fx.colabaAlert = await alert("colaba", { status: "published", area_id: fx.colaba.id });
  fx.expiredAlert = await alert("expired", { status: "published", expires_at: days(-1) });
  fx.draftAlert = await alert("draft", { status: "draft" });
});

after(cleanup);

const slugs = (list) => list.map((x) => x.slug);
const titles = (list) => list.map((x) => x.title);

describe("areas", () => {
  test("GET /api/areas returns the eight areas in map order", async () => {
    const res = await visitor.get("/api/areas");
    assert.equal(res.status, 200);
    assert.deepEqual(slugs(res.body.data), [
      "colaba", "fort-kala-ghoda", "bandra", "juhu", "andheri", "dadar", "lower-parel", "powai",
    ]);
    assert.ok("image_url" in res.body.data[0]);
    assert.ok(!("image_path" in res.body.data[0]));
  });

  test("GET /api/areas/:slug returns one area, 404 for unknown, 400 for invalid", async () => {
    assert.equal((await visitor.get("/api/areas/bandra")).body.data.name, "Bandra");
    assert.equal((await visitor.get("/api/areas/atlantis")).status, 404);
    const bad = await visitor.get("/api/areas/Not%20A%20Slug");
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, "invalid_request");
  });
});

describe("places", () => {
  test("only published places are listed", async () => {
    const res = await visitor.get(`/api/places?q=${P}&limit=50`);
    assert.equal(res.status, 200);
    assert.deepEqual(slugs(res.body.data).sort(), [`${P}-pub`, `${P}-pub2`]);
    assert.ok(!("status" in res.body.data[0]), "status is not exposed publicly");
  });

  test("draft and archived places return 404 by id and by slug", async () => {
    for (const p of [fx.draftPlace, fx.archPlace]) {
      assert.equal((await visitor.get(`/api/places/${p.id}`)).status, 404);
      assert.equal((await visitor.get(`/api/places/${p.slug}`)).status, 404);
    }
    const ok = await visitor.get(`/api/places/${fx.pubPlace.id}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.area.slug, "bandra");
    assert.deepEqual(slugs(ok.body.data.categories), [fx.cafe.slug]);
    assert.equal((await visitor.get(`/api/places/${fx.pubPlace.slug}`)).body.data.id, fx.pubPlace.id);
  });

  test("filters by area and category", async () => {
    const byArea = await visitor.get(`/api/places?q=${P}&area=colaba`);
    assert.deepEqual(slugs(byArea.body.data), [`${P}-pub2`]);
    const byCat = await visitor.get(`/api/places?category=${fx.cafe.slug}`);
    assert.deepEqual(slugs(byCat.body.data), [`${P}-pub`], "draft place with the same category is hidden");
    assert.deepEqual(slugs(byCat.body.data[0].categories), [fx.cafe.slug], "full category list kept");
    assert.ok(!("cat_filter" in byCat.body.data[0]));
  });

  test("paginates with meta", async () => {
    const res = await visitor.get(`/api/places?q=${P}&limit=1&page=2`);
    assert.equal(res.body.data.length, 1);
    assert.deepEqual(res.body.meta, { page: 2, limit: 1, total: 2, total_pages: 2 });
  });

  test("rejects invalid parameters with 400", async () => {
    for (const qs of ["page=0", "page=abc", "limit=500", "area=atlantis", "area=Bad!", "category=no-such-cat"]) {
      const res = await visitor.get(`/api/places?${qs}`);
      assert.equal(res.status, 400, qs);
      assert.equal(res.body.error.code, "invalid_request", qs);
    }
    assert.equal((await visitor.get("/api/places/not a valid id!")).status, 400);
  });
});

describe("events", () => {
  test("lists upcoming published events only by default", async () => {
    const res = await visitor.get(`/api/events?q=${P}`);
    assert.deepEqual(slugs(res.body.data), [fx.upcoming.slug, fx.venueHidden.slug]);
  });

  test("include_past=true adds finished events; drafts stay hidden", async () => {
    const res = await visitor.get(`/api/events?q=${P}&include_past=true`);
    assert.deepEqual(slugs(res.body.data), [fx.past.slug, fx.upcoming.slug, fx.venueHidden.slug]);
    assert.equal((await visitor.get(`/api/events/${fx.draftEvent.id}`)).status, 404);
  });

  test("filters by area, category and date range", async () => {
    assert.deepEqual(slugs((await visitor.get(`/api/events?q=${P}&area=bandra`)).body.data), [fx.upcoming.slug]);
    assert.deepEqual(slugs((await visitor.get(`/api/events?category=${fx.gig.slug}`)).body.data), [fx.upcoming.slug]);
    const ranged = await visitor.get(`/api/events?q=${P}&from=${days(10).slice(0, 10)}`);
    assert.deepEqual(slugs(ranged.body.data), [fx.venueHidden.slug]);
    assert.equal((await visitor.get("/api/events?from=2026-13-45")).status, 400);
    assert.equal((await visitor.get("/api/events?from=2026-12-31&to=2026-01-01")).status, 400);
    assert.equal((await visitor.get("/api/events?include_past=maybe")).status, 400);
  });

  test("event detail shows a published venue, and hides an unpublished one", async () => {
    const withVenue = await visitor.get(`/api/events/${fx.upcoming.slug}`);
    assert.equal(withVenue.body.data.venue.slug, fx.pubPlace.slug);
    const hidden = await visitor.get(`/api/events/${fx.venueHidden.id}`);
    assert.equal(hidden.status, 200);
    assert.equal(hidden.body.data.venue, null);
  });
});

describe("stories", () => {
  test("list shows published stories without full content or author", async () => {
    const res = await visitor.get(`/api/stories?q=${P}`);
    assert.deepEqual(slugs(res.body.data), [fx.pubStory.slug]);
    assert.ok(!("content" in res.body.data[0]));
    assert.ok(!("author_id" in res.body.data[0]));
    assert.ok(res.body.data[0].published_at);
  });

  test("detail includes content; draft story is 404", async () => {
    const res = await visitor.get(`/api/stories/${fx.pubStory.slug}`);
    assert.equal(res.body.data.content, "# Hello");
    assert.ok(!("author_id" in res.body.data));
    assert.equal((await visitor.get(`/api/stories/${fx.draftStory.slug}`)).status, 404);
  });
});

describe("alerts", () => {
  test("only published, unexpired alerts; most severe first", async () => {
    const mine = (await visitor.get("/api/alerts")).body.data.filter((a) => a.title.startsWith(P));
    // critical first, then the two "info" alerts newest first; expired and draft absent
    assert.deepEqual(titles(mine), [`${P} bandra`, `${P} colaba`, `${P} live`]);
    assert.equal(mine[0].severity, "critical");
  });

  test("?area= returns that area's alerts plus city-wide ones", async () => {
    const mine = (await visitor.get("/api/alerts?area=bandra")).body.data.filter((a) => a.title.startsWith(P));
    assert.deepEqual(titles(mine).sort(), [`${P} bandra`, `${P} live`]);
    assert.equal((await visitor.get("/api/alerts?area=atlantis")).status, 400);
  });
});

describe("search and categories", () => {
  test("search finds published content across types, never drafts", async () => {
    const res = await visitor.get(`/api/search?q=${P}&limit=20`);
    assert.equal(res.status, 200);
    assert.deepEqual(slugs(res.body.data.places).sort(), [`${P}-pub`, `${P}-pub2`]);
    assert.deepEqual(slugs(res.body.data.events).sort(), [fx.past.slug, fx.upcoming.slug, fx.venueHidden.slug].sort());
    assert.deepEqual(slugs(res.body.data.stories), [fx.pubStory.slug]);
  });

  test("search ?type= limits to one kind; areas are searchable", async () => {
    const res = await visitor.get("/api/search?q=bandstand&type=areas");
    assert.deepEqual(slugs(res.body.data.areas), ["bandra"]);
    assert.deepEqual(res.body.data.places, []);
  });

  test("search validates its parameters", async () => {
    for (const qs of ["", "q=a", "q=ok&type=users", "q=ok&limit=99", `q=${"x".repeat(101)}`]) {
      assert.equal((await visitor.get(`/api/search?${qs}`)).status, 400, qs);
    }
  });

  test("search input with filter syntax is treated as plain text", async () => {
    const res = await visitor.get(`/api/search?q=${encodeURIComponent("x),status.eq.draft,(name")}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.places.length, 0);
  });

  test("categories can be filtered by type", async () => {
    const res = await visitor.get("/api/categories?type=event");
    assert.ok(res.body.data.every((c) => c.category_type === "event"));
    assert.ok(slugs(res.body.data).includes(fx.gig.slug));
    assert.equal((await visitor.get("/api/categories?type=x")).status, 400);
  });
});
