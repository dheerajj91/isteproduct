// Admin API: authentication, authorization on every protected route, and
// the content lifecycle (create, edit, publish, unpublish, archive, delete).

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import {
  adminBrowser,
  cleanup,
  Browser,
  days,
  getAdmin,
  getStranger,
  removeContentFixtures,
  service,
  strangerBrowser,
  TEST_PREFIX,
  uid,
} from "./helpers.mjs";

const P = `${TEST_PREFIX}${uid()}`;
let admin; // Browser signed in as the admin
let stranger; // Browser signed in as a non-admin account
let bandra;

before(async () => {
  await removeContentFixtures();
  admin = await adminBrowser();
  stranger = await strangerBrowser();
  bandra = (await new Browser().get("/api/areas/bandra")).body.data;
});
after(cleanup);

const SAMPLE_ID = "00000000-0000-4000-8000-000000000000";
const PROTECTED = [
  ["GET", "/api/admin/me"],
  ["GET", "/api/admin/enquiries"],
  ["GET", "/api/admin/places"],
  ["POST", "/api/admin/places"],
  ["GET", `/api/admin/places/${SAMPLE_ID}`],
  ["PATCH", `/api/admin/places/${SAMPLE_ID}`],
  ["DELETE", `/api/admin/places/${SAMPLE_ID}`],
  ["POST", "/api/admin/events"],
  ["PATCH", `/api/admin/events/${SAMPLE_ID}`],
  ["POST", "/api/admin/stories"],
  ["DELETE", `/api/admin/stories/${SAMPLE_ID}`],
  ["POST", "/api/admin/alerts"],
  ["POST", "/api/admin/categories"],
  ["PATCH", `/api/admin/areas/${SAMPLE_ID}`],
  ["GET", "/api/admin/images?folder=places"],
  ["DELETE", "/api/admin/images?path=places/x.png"],
];

describe("authentication and authorization", () => {
  test("every admin route returns 401 when signed out", async () => {
    const visitor = new Browser();
    for (const [method, path] of PROTECTED) {
      const res = await visitor.req(method, path, method === "GET" || method === "DELETE" ? {} : { json: {} });
      assert.equal(res.status, 401, `${method} ${path}`);
      assert.equal(res.body.error.code, "unauthorized");
    }
  });

  test("every admin route returns 403 for a signed-in non-admin account", async () => {
    for (const [method, path] of PROTECTED) {
      const res = await stranger.req(method, path, method === "GET" || method === "DELETE" ? {} : { json: {} });
      assert.equal(res.status, 403, `${method} ${path}`);
      assert.equal(res.body.error.code, "forbidden");
    }
  });

  test("login validates input and does not reveal which part was wrong", async () => {
    const b = new Browser();
    assert.equal((await b.post("/api/admin/login", {})).status, 400);
    const { email } = await getAdmin();
    const wrong = await b.post("/api/admin/login", { email, password: "wrong-password" });
    assert.equal(wrong.status, 401);
    const unknown = await b.post("/api/admin/login", { email: "nobody@example.com", password: "x" });
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error.message, unknown.body.error.message);
    assert.equal(b.cookies.size, 0);
  });

  test("a valid non-admin account cannot log in through the admin endpoint", async () => {
    const s = await getStranger();
    const b = new Browser();
    const res = await b.post("/api/admin/login", { email: s.email, password: s.password });
    assert.equal(res.status, 403);
    assert.equal((await b.get("/api/admin/me")).status, 401, "session cookies were cleared");
  });

  test("admin login sets an HTTP-only session; /me identifies the admin", async () => {
    const { email, password } = await getAdmin();
    const b = new Browser();
    const res = await b.post("/api/admin/login", { email, password });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, email);
    const setCookie = res.headers.getSetCookie().join("\n");
    assert.match(setCookie, /sb-.*-auth-token/);
    const me = await b.get("/api/admin/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, email);
  });

  test("logout ends the session", async () => {
    const b = await adminBrowser();
    assert.equal((await b.post("/api/admin/logout")).status, 200);
    assert.equal((await b.get("/api/admin/me")).status, 401);
  });

  test("cross-site write requests are refused even with a valid session", async () => {
    const res = await admin.post(
      "/api/admin/categories",
      { name: "x", category_type: "place" },
      { headers: { origin: "https://evil.example" } },
    );
    assert.equal(res.status, 403);
  });

  test("there is no public sign-up endpoint", async () => {
    assert.equal((await new Browser().post("/api/admin/signup", {})).status, 404);
  });
});

describe("content lifecycle", () => {
  test("create, edit, publish, unpublish, archive and delete a place", async () => {
    const visitor = new Browser();
    const cat = (await admin.post("/api/admin/categories", { name: `${P} Chai`, category_type: "place" })).body.data;
    assert.equal(cat.slug, `${P}-chai`, "slug is generated from the name");

    const created = await admin.post("/api/admin/places", {
      name: `${P} Chai Stop`,
      area_id: bandra.id,
      address: "Hill Road",
      category_ids: [cat.id],
    });
    assert.equal(created.status, 201);
    const place = created.body.data;
    assert.equal(place.status, "draft", "new content defaults to draft");
    assert.equal(place.slug, `${P}-chai-stop`);
    assert.deepEqual(place.categories.map((c) => c.id), [cat.id]);
    assert.equal(place.area.slug, "bandra");

    assert.equal((await visitor.get(`/api/places/${place.id}`)).status, 404, "draft is not public");

    const edited = await admin.patch(`/api/admin/places/${place.id}`, { description: "Cutting chai", category_ids: [] });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.data.description, "Cutting chai");
    assert.deepEqual(edited.body.data.categories, []);

    assert.equal((await admin.patch(`/api/admin/places/${place.id}`, { status: "published" })).status, 200);
    assert.equal((await visitor.get(`/api/places/${place.id}`)).status, 200, "published is public");

    assert.equal((await admin.patch(`/api/admin/places/${place.id}`, { status: "draft" })).status, 200);
    assert.equal((await visitor.get(`/api/places/${place.id}`)).status, 404, "unpublished is hidden again");

    assert.equal((await admin.patch(`/api/admin/places/${place.id}`, { status: "archived" })).status, 200);
    assert.equal((await visitor.get(`/api/places/${place.id}`)).status, 404, "archived is hidden");
    const archivedList = await admin.get(`/api/admin/places?status=archived&q=${P}`);
    assert.deepEqual(archivedList.body.data.map((p) => p.id), [place.id], "admin still sees archived");

    assert.equal((await admin.del(`/api/admin/places/${place.id}`)).status, 200);
    assert.equal((await admin.get(`/api/admin/places/${place.id}`)).status, 404);
    assert.equal((await admin.del(`/api/admin/places/${place.id}`)).status, 404);
  });

  test("events: create with venue and category, enforce end after start", async () => {
    const cat = (await admin.post("/api/admin/categories", { name: `${P} Gig`, category_type: "event" })).body.data;
    const res = await admin.post("/api/admin/events", {
      title: `${P} Open Mic`,
      start_time: days(2),
      end_time: days(2.1),
      ticket_url: "https://tickets.example.com/x",
      area_id: bandra.id,
      category_ids: [cat.id],
      status: "published",
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const event = res.body.data;

    const bad = await admin.patch(`/api/admin/events/${event.id}`, { end_time: days(1) });
    assert.equal(bad.status, 400, "end_time before start_time is rejected by the database rule");

    const badLink = await admin.patch(`/api/admin/events/${event.id}`, { ticket_url: "javascript:alert(1)" });
    assert.equal(badLink.status, 400);

    assert.equal((await admin.patch(`/api/admin/events/${event.id}`, { status: "archived" })).status, 200);
    assert.equal((await new Browser().get(`/api/events/${event.id}`)).status, 404);
    assert.equal((await admin.del(`/api/admin/events/${event.id}`)).status, 200);
  });

  test("stories: publishing stamps published_at; the admin is the author", async () => {
    const res = await admin.post("/api/admin/stories", { title: `${P} Monsoon Diaries`, content: "Rain." });
    assert.equal(res.status, 201);
    const story = res.body.data;
    assert.equal(story.published_at, null);

    const published = await admin.patch(`/api/admin/stories/${story.id}`, { status: "published" });
    assert.ok(published.body.data.published_at);
    const me = await admin.get("/api/admin/me");
    assert.equal(published.body.data.author_id, me.body.data.user.id);

    assert.equal((await new Browser().get(`/api/stories/${story.slug}`)).status, 200);
    assert.equal((await admin.del(`/api/admin/stories/${story.id}`)).status, 200);
    assert.equal((await new Browser().get(`/api/stories/${story.slug}`)).status, 404);
  });

  test("alerts: create, expire and delete", async () => {
    const res = await admin.post("/api/admin/alerts", {
      title: `${P} Western line delay`,
      message: "Trains running 15 min late.",
      severity: "warning",
      status: "published",
    });
    assert.equal(res.status, 201);
    const alert = res.body.data;
    const live = (await new Browser().get("/api/alerts")).body.data.map((a) => a.id);
    assert.ok(live.includes(alert.id));

    await admin.patch(`/api/admin/alerts/${alert.id}`, { expires_at: days(-0.01) });
    const after = (await new Browser().get("/api/alerts")).body.data.map((a) => a.id);
    assert.ok(!after.includes(alert.id), "expired alert disappears");
    assert.equal((await admin.del(`/api/admin/alerts/${alert.id}`)).status, 200);
  });

  test("areas can be edited but not created or deleted", async () => {
    const original = bandra.description;
    const res = await admin.patch(`/api/admin/areas/${bandra.id}`, { description: "Edited by test" });
    assert.equal(res.status, 200);
    assert.equal((await new Browser().get("/api/areas/bandra")).body.data.description, "Edited by test");
    await admin.patch(`/api/admin/areas/${bandra.id}`, { description: original });
    assert.equal((await new Browser().get("/api/areas/bandra")).body.data.description, original);

    assert.equal((await admin.post("/api/admin/areas", { name: "Thane" })).status, 405);
    assert.equal((await admin.del(`/api/admin/areas/${bandra.id}`)).status, 405);
  });

  test("validation errors are reported per field", async () => {
    const res = await admin.post("/api/admin/places", {
      name: "",
      slug: "Bad Slug!",
      area_id: "nope",
      image_path: "../../etc/passwd",
      status: "live",
      author_id: SAMPLE_ID,
    });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.details.fields).sort(), [
      "area_id", "author_id", "image_path", "name", "slug", "status",
    ]);

    const empty = await admin.patch(`/api/admin/places/${SAMPLE_ID}`, {});
    assert.equal(empty.status, 400);
    assert.equal((await admin.patch(`/api/admin/places/${SAMPLE_ID}`, { name: "x" })).status, 404);
    assert.equal((await admin.get("/api/admin/places/not-a-uuid")).status, 400);
    assert.equal((await admin.get("/api/admin/places?status=live")).status, 400);
  });

  test("duplicate slugs and wrong category types are rejected", async () => {
    const a = await admin.post("/api/admin/places", { name: `${P} Dup`, area_id: bandra.id });
    assert.equal(a.status, 201);
    const b = await admin.post("/api/admin/places", { name: `${P} Dup`, area_id: bandra.id });
    assert.equal(b.status, 409);
    assert.equal(b.body.error.code, "conflict");

    const eventCat = (await admin.post("/api/admin/categories", { name: `${P} Show`, category_type: "event" })).body.data;
    const wrongType = await admin.patch(`/api/admin/places/${a.body.data.id}`, { category_ids: [eventCat.id] });
    assert.equal(wrongType.status, 400);

    const missingArea = await admin.post("/api/admin/places", { name: `${P} Nowhere`, area_id: SAMPLE_ID });
    assert.equal(missingArea.status, 409, "unknown area id is a foreign-key conflict");
  });

  test("the admin can read submitted enquiries", async () => {
    const email = `admin-check-${uid()}@apitest.example.com`;
    await new Browser().post("/api/enquiries", { name: "For Admin", email, phone: "022 2345 6789" });
    const res = await admin.get("/api/admin/enquiries?limit=100");
    assert.equal(res.status, 200);
    assert.ok(res.body.data.some((e) => e.email === email));
    assert.ok(res.body.meta.total >= 1);
    await service.from("enquiries").delete().eq("email", email);
  });
});
