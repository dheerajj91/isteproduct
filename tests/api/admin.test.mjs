// Admin API: authentication, authorization on every protected route, and
// the content lifecycle (create, edit, publish, unpublish, archive, delete).

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { loginAccountKey } from "../../src/lib/api/rate-limit-keys.ts";
import {
  adminBrowser,
  BASE,
  cleanup,
  Browser,
  days,
  getAdmin,
  getStranger,
  removeContentFixtures,
  resetRateLimits,
  service,
  signedInClient,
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
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // src/lib/supabase/cookie-options.ts

/** The Set-Cookie lines for the Supabase session cookies, parsed. */
function sessionCookies(res) {
  return res.headers
    .getSetCookie()
    .filter((line) => /^sb-[^=]*-auth-token/.test(line))
    .map((line) => {
      const [pair, ...attrs] = line.split(";").map((p) => p.trim());
      const flags = new Map(
        attrs.map((a) => {
          const eq = a.indexOf("=");
          return eq < 0 ? [a.toLowerCase(), true] : [a.slice(0, eq).toLowerCase(), a.slice(eq + 1)];
        }),
      );
      return { name: pair.slice(0, pair.indexOf("=")), value: pair.slice(pair.indexOf("=") + 1), flags, line };
    });
}

/** Every session cookie is HttpOnly, SameSite=Lax, Path=/ and has the expected Max-Age. */
function assertSessionFlags(cookies, maxAge) {
  assert.ok(cookies.length > 0, "a session cookie was written");
  for (const c of cookies) {
    assert.equal(c.flags.get("httponly"), true, `HttpOnly: ${c.line}`);
    assert.equal(String(c.flags.get("samesite")).toLowerCase(), "lax", `SameSite=Lax: ${c.line}`);
    assert.equal(c.flags.get("path"), "/", `Path=/: ${c.line}`);
    assert.equal(Number(c.flags.get("max-age")), maxAge, `Max-Age: ${c.line}`);
    // The dev server is plain http: Secure is only added in production.
    if (BASE_IS_HTTP_DEV) assert.equal(c.flags.has("secure"), false, `no Secure over http dev: ${c.line}`);
  }
}
const BASE_IS_HTTP_DEV = BASE.startsWith("http://localhost");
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
    const removed = sessionCookies(res);
    assert.ok(removed.length > 0, "the cookies set during sign-in are removed again");
    for (const c of removed) assert.equal(Number(c.flags.get("max-age")), 0, c.line);
  });

  test("admin login sets HttpOnly, SameSite=Lax, 7-day session cookies; /me identifies the admin", async () => {
    const { email, password } = await getAdmin();
    const b = new Browser();
    const res = await b.post("/api/admin/login", { email, password });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, email);
    assertSessionFlags(sessionCookies(res), SESSION_MAX_AGE);
    const me = await b.get("/api/admin/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, email);
  });

  test("logout ends the session and removes the cookies", async () => {
    const b = await adminBrowser();
    const res = await b.post("/api/admin/logout");
    assert.equal(res.status, 200);
    for (const c of sessionCookies(res)) assert.equal(Number(c.flags.get("max-age")), 0, c.line);
    assert.equal(b.cookies.size, 0, "no session cookie is left in the browser");
    assert.equal((await b.get("/api/admin/me")).status, 401);
  });

  test("a session refreshed by the /admin proxy keeps the same cookie flags", async () => {
    // Make the stored access token look expired, so the proxy must refresh it.
    const b = await adminBrowser();
    const names = [...b.cookies.keys()].filter((n) => /^sb-.*-auth-token(\.\d+)?$/.test(n)).sort();
    const base = names[0].replace(/\.\d+$/, "");
    const raw = names.map((n) => b.cookies.get(n)).join("");
    const session = JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8"));
    session.expires_at = Math.floor(Date.now() / 1000) - 60;
    for (const n of names) b.cookies.delete(n);
    b.cookies.set(base, "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url"));

    const res = await b.get("/admin");
    assert.equal(res.status, 200, "the admin page still opens");
    assertSessionFlags(sessionCookies(res).filter((c) => Number(c.flags.get("max-age")) !== 0), SESSION_MAX_AGE);
    assert.equal((await b.get("/api/admin/me")).status, 200, "the refreshed session works for the API");
  });

  test("admin pages cannot be framed by other sites; security headers are set", async () => {
    for (const path of ["/admin/login", "/admin"]) {
      const res = await fetch(BASE + path, { redirect: "manual" });
      assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/, path);
      assert.equal(res.headers.get("x-frame-options"), "DENY", path);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff", path);
    }
    const pub = await fetch(BASE + "/api/areas");
    assert.equal(pub.headers.get("x-content-type-options"), "nosniff");
    assert.equal(pub.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.equal(pub.headers.get("x-frame-options"), null, "public routes are not blocked from framing");
  });

  test("a successful admin sign-in clears that account's failed-attempt counter", async () => {
    await resetRateLimits();
    const { email, password } = await getAdmin();
    const b = new Browser();
    assert.equal((await b.post("/api/admin/login", { email, password: "wrong-password" })).status, 401);
    const key = loginAccountKey(email);
    const before = await service.from("rate_limits").select("hits").eq("key", key).maybeSingle();
    assert.equal(before.data?.hits, 1, "the failed attempt was counted for the account");
    assert.equal((await b.post("/api/admin/login", { email, password })).status, 200);
    const after = await service.from("rate_limits").select("hits").eq("key", key).maybeSingle();
    assert.equal(after.data, null, "the counter was cleared");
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

describe("atomic content + category writes", () => {
  const categoriesOf = async (table, id) => {
    const junction = table === "places" ? "place_categories" : "event_categories";
    const fk = table === "places" ? "place_id" : "event_id";
    const { data, error } = await service.from(junction).select("category_id").eq(fk, id);
    if (error) throw error;
    return data.map((r) => r.category_id).sort();
  };

  test("a PATCH whose row change fails leaves the categories untouched", async () => {
    const cat = (await admin.post("/api/admin/categories", { name: `${P} Keep`, category_type: "place" })).body.data;
    const a = (await admin.post("/api/admin/places", { name: `${P} Atomic A`, area_id: bandra.id, category_ids: [cat.id] })).body.data;
    const b = (await admin.post("/api/admin/places", { name: `${P} Atomic B`, area_id: bandra.id })).body.data;

    // Duplicate slug + clearing categories: the row write fails, so nothing changes.
    const res = await admin.patch(`/api/admin/places/${a.id}`, { slug: b.slug, category_ids: [] });
    assert.equal(res.status, 409);
    assert.deepEqual(await categoriesOf("places", a.id), [cat.id], "categories were not deleted");
    const reread = (await admin.get(`/api/admin/places/${a.id}`)).body.data;
    assert.equal(reread.slug, a.slug);
    assert.equal(reread.updated_at, a.updated_at, "the row was not modified");
  });

  test("a failure during category assignment rolls back the whole save (create and update)", async () => {
    // Call the same database function the API uses, as the signed-in admin,
    // with a category id that passes nothing: the category step fails.
    const db = await signedInClient(await getAdmin());
    const cat = (await admin.post("/api/admin/categories", { name: `${P} Real`, category_type: "place" })).body.data;
    const place = (await admin.post("/api/admin/places", { name: `${P} Rollback`, area_id: bandra.id, category_ids: [cat.id] })).body.data;
    const missing = "00000000-0000-4000-8000-0000deadbeef";

    const create = await db.rpc("admin_save_tagged_item", {
      p_table: "places",
      p_id: null,
      p_values: { name: `${P} Orphan`, slug: `${P}-orphan`, area_id: bandra.id },
      p_category_ids: [missing],
    });
    assert.equal(create.error?.code, "23503");
    const orphan = await service.from("places").select("id").eq("slug", `${P}-orphan`);
    assert.deepEqual(orphan.data, [], "no place was created without its categories");

    const update = await db.rpc("admin_save_tagged_item", {
      p_table: "places",
      p_id: place.id,
      p_values: { name: `${P} Renamed` },
      p_category_ids: [missing],
    });
    assert.equal(update.error?.code, "23503");
    assert.deepEqual(await categoriesOf("places", place.id), [cat.id], "old categories are still there");
    const reread = (await admin.get(`/api/admin/places/${place.id}`)).body.data;
    assert.equal(reread.name, place.name, "the row change was rolled back too");
    assert.equal(reread.updated_at, place.updated_at);
    await db.auth.signOut({ scope: "local" });
  });

  test("events: values and categories are saved together; PATCH without category_ids keeps them", async () => {
    const gig = (await admin.post("/api/admin/categories", { name: `${P} Atomic gig`, category_type: "event" })).body.data;
    const ev = await admin.post("/api/admin/events", { title: `${P} Atomic event`, start_time: days(3), category_ids: [gig.id] });
    assert.equal(ev.status, 201);
    assert.deepEqual(ev.body.data.categories.map((c) => c.id), [gig.id]);
    const edited = await admin.patch(`/api/admin/events/${ev.body.data.id}`, { title: `${P} Atomic event 2` });
    assert.equal(edited.status, 200);
    assert.deepEqual(edited.body.data.categories.map((c) => c.id), [gig.id], "categories kept");
    assert.equal((await admin.patch(`/api/admin/events/${SAMPLE_ID}`, { category_ids: [] })).status, 404);
  });

  test("a non-admin account cannot use the save function", async () => {
    const db = await signedInClient(await getStranger());
    const res = await db.rpc("admin_save_tagged_item", {
      p_table: "places",
      p_id: null,
      p_values: { name: `${P} Evil`, slug: `${P}-evil`, area_id: bandra.id },
      p_category_ids: null,
    });
    assert.equal(res.error?.code, "42501");
    assert.deepEqual((await service.from("places").select("id").eq("slug", `${P}-evil`)).data, []);
    await db.auth.signOut({ scope: "local" });
  });
});
