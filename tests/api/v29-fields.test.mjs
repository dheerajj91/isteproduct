// The v29 integration (migration 005): Google Maps links, long text, event
// venues, topics, enquiry review status, and that a CMS change reaches the
// public website straight away (cache refresh).
// Needs the local admin: set TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { adminBrowser, Browser, cleanup, days, removeContentFixtures, service, strangerBrowser, TEST_PREFIX, uid } from "./helpers.mjs";

const P = `${TEST_PREFIX}${uid()}`;
const MAPS = "https://maps.app.goo.gl/abc123";
let admin;
let stranger;
let bandra;

before(async () => {
  await removeContentFixtures();
  admin = await adminBrowser();
  stranger = await strangerBrowser();
  bandra = (await new Browser().get("/api/areas/bandra")).body.data;
});
after(cleanup);

/** The public HTML of a page. */
const page = async (path) => {
  const res = await fetch(new URL(path, "http://localhost:3000"));
  return { status: res.status, html: await res.text() };
};

test("places: only Google Maps links are accepted for directions", async () => {
  for (const bad of ["https://example.com/maps", "http://maps.google.com/x", "javascript:alert(1)", "https://google.com.evil.example/maps"]) {
    const res = await admin.post("/api/admin/places", { name: `${P} bad map`, area_id: bandra.id, google_maps_url: bad });
    assert.equal(res.status, 400, bad);
    assert.ok(res.body.error.details.fields.google_maps_url, bad);
  }
});

test("a place published in the CMS appears on the website at once, and disappears when unpublished", async () => {
  const name = `${P} Chai Corner`;
  const created = await admin.post("/api/admin/places", {
    name,
    area_id: bandra.id,
    description: "Short line.",
    body: "The long story of this place.",
    address: "1 Hill Road, Bandra West",
    google_maps_url: MAPS,
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const { id, slug } = created.body.data;
  assert.equal(created.body.data.google_maps_url, MAPS);
  assert.equal(created.body.data.body, "The long story of this place.");

  // Draft: not on the site.
  assert.ok(!(await page(`/places/${slug}`)).html.includes("The long story of this place."), "a draft is never shown");

  assert.equal((await admin.patch(`/api/admin/places/${id}`, { status: "published" })).status, 200);
  const live = await page(`/places/${slug}`);
  assert.ok(live.html.includes("The long story of this place."), "published place is visible");
  assert.ok(live.html.includes("1 Hill Road, Bandra West"), "street address is shown");
  assert.ok(live.html.includes(MAPS), "Get directions uses the Google Maps link");

  assert.equal((await admin.patch(`/api/admin/places/${id}`, { status: "draft" })).status, 200);
  assert.ok(!(await page(`/places/${slug}`)).html.includes("The long story of this place."), "unpublished place is gone");
});

test("events: free-text venue, address and map link", async () => {
  const created = await admin.post("/api/admin/events", {
    title: `${P} Rooftop jazz`,
    start_time: days(3),
    area_id: bandra.id,
    venue_name: `${P} Terrace Club`,
    address: "Carter Road, Bandra West",
    google_maps_url: MAPS,
    status: "published",
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const live = await page(`/events/${created.body.data.slug}`);
  assert.ok(live.html.includes(`${P} Terrace Club`), "venue name is shown");

  const bad = await admin.post("/api/admin/events", { title: `${P} x`, start_time: days(3), google_maps_url: "https://example.com" });
  assert.equal(bad.status, 400);
});

test("topics: create, use on a story, cannot delete while in use", async () => {
  const topic = await admin.post("/api/admin/topics", { name: `${P} Monsoon` });
  assert.equal(topic.status, 201, JSON.stringify(topic.body));
  const story = await admin.post("/api/admin/stories", { title: `${P} Rain diary`, content: "Wet.", topic_id: topic.body.data.id });
  assert.equal(story.status, 201, JSON.stringify(story.body));
  assert.equal(story.body.data.topic.slug, topic.body.data.slug);

  assert.equal((await admin.del(`/api/admin/topics/${topic.body.data.id}`)).status, 409, "in use");
  assert.equal((await admin.del(`/api/admin/stories/${story.body.data.id}`)).status, 200);
  assert.equal((await admin.del(`/api/admin/topics/${topic.body.data.id}`)).status, 200, "unused now");

  assert.equal((await new Browser().post("/api/admin/topics", { name: `${P} anon` })).status, 401);
  assert.equal((await stranger.post("/api/admin/topics", { name: `${P} stranger` })).status, 403);
});

test("enquiries: the admin can change only the review status", async () => {
  const email = `v-${uid()}@apitest.example.com`;
  assert.equal((await new Browser().post("/api/enquiries", { name: "Visitor", email, type: "place", subject: "Try this" })).status, 201);
  const { data } = await service.from("enquiries").select("id").eq("email", email).single();

  const listed = await admin.get("/api/admin/enquiries?status=new&limit=100");
  assert.ok(listed.body.data.some((e) => e.id === data.id && e.subject === "Try this" && e.enquiry_type === "place"));

  const ok = await admin.patch(`/api/admin/enquiries/${data.id}`, { status: "in_review" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.status, "in_review");

  assert.equal((await admin.patch(`/api/admin/enquiries/${data.id}`, { status: "in_review", message: "edited" })).status, 400);
  assert.equal((await admin.patch(`/api/admin/enquiries/${data.id}`, { status: "done" })).status, 400);
  assert.equal((await new Browser().patch(`/api/admin/enquiries/${data.id}`, { status: "closed" })).status, 401);
  assert.equal((await stranger.patch(`/api/admin/enquiries/${data.id}`, { status: "closed" })).status, 403);
});
