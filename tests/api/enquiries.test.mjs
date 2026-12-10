// POST /api/enquiries: validation, abuse protection, and that visitors can
// never read enquiries back.

import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";

import { Browser, resetRateLimits, service, uid } from "./helpers.mjs";

const cleanup = () => service.from("enquiries").delete().like("email", "%@apitest.example.com");
after(cleanup);
// Every test starts with a fresh enquiry counter (shared in the database).
beforeEach(resetRateLimits);

// How the dev server identifies clients (src/lib/api/rate-limit-keys.ts).
const PROXY = (process.env.TRUSTED_PROXY ?? "").trim().toLowerCase();

const valid = () => ({ name: "Test Visitor", email: `v-${uid()}@apitest.example.com`, phone: "+91 98765 43210" });

test("a valid enquiry is stored and only an acknowledgement is returned", async () => {
  const body = valid();
  const res = await new Browser().post("/api/enquiries", body);
  assert.equal(res.status, 201);
  assert.deepEqual(res.body, { data: { received: true } });

  const { data } = await service.from("enquiries").select("name, email, phone").eq("email", body.email);
  assert.deepEqual(data, [body]);
});

test("missing or malformed fields are rejected with per-field messages", async () => {
  const cases = [
    [{}, ["name", "email"]], // phone is optional (005_v29_content_fields.sql)
    [{ name: "   ", email: "a@b.co", phone: "+91 98765 43210" }, ["name"]],
    [{ ...valid(), email: "not-an-email" }, ["email"]],
    [{ ...valid(), email: "a b@c.de" }, ["email"]],
    [{ ...valid(), phone: "call me" }, ["phone"]],
    [{ ...valid(), phone: "12" }, ["phone"]],
    [{ ...valid(), name: "x".repeat(121) }, ["name"]],
    [{ ...valid(), name: 42 }, ["name"]],
    [{ ...valid(), type: "listing" }, ["type"]],
    [{ ...valid(), links: ["https://a.example", "https://b.example", "https://c.example", "https://d.example"] }, ["links"]],
    [{ ...valid(), links: ["javascript:alert(1)"] }, ["links"]],
    [{ ...valid(), links: "https://a.example" }, ["links"]],
    [{ ...valid(), area: "Not A Slug" }, ["area"]],
    [{ ...valid(), area: "atlantis" }, ["area"]],
    [{ ...valid(), type: "event", event_date: "20/12/2026" }, ["event_date"]],
    [{ ...valid(), type: "event", event_time: "6pm" }, ["event_time"]],
    [{ ...valid(), message: "x".repeat(2001) }, ["message"]],
  ];
  for (const [body, fields] of cases) {
    await resetRateLimits(); // 8 submissions in one test: keep under the limit of 5
    const res = await new Browser().post("/api/enquiries", body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, "validation_failed");
    assert.deepEqual(Object.keys(res.body.error.details.fields).sort(), fields.sort(), JSON.stringify(body));
  }
});

test("non-JSON, invalid JSON and oversized bodies are rejected", async () => {
  const b = new Browser();
  assert.equal((await b.req("POST", "/api/enquiries", { form: new URLSearchParams(valid()) })).status, 415);
  const badJson = await b.req("POST", "/api/enquiries", {
    headers: { "content-type": "application/json" },
  });
  assert.equal(badJson.status, 400);
  assert.equal((await new Browser().post("/api/enquiries", [valid()])).status, 400);
  const huge = await new Browser().post("/api/enquiries", { ...valid(), name: "x".repeat(20_000) });
  assert.equal(huge.status, 413);
});

test("a suggestion is stored as an enquiry for the editors, and creates no content", async () => {
  const body = {
    ...valid(),
    phone: "",
    type: "event",
    subject: "Rooftop jazz",
    message: "Every Friday on the terrace.",
    links: ["https://example.com/jazz"],
    area: "bandra",
    event_date: "2030-01-10",
    event_time: "19:30",
  };
  const before = await service.from("events").select("id", { count: "exact", head: true });
  const res = await new Browser().post("/api/enquiries", body);
  assert.equal(res.status, 201);

  const { data } = await service
    .from("enquiries")
    .select("phone, enquiry_type, subject, message, links, event_date, event_time, status, area:areas(slug)")
    .eq("email", body.email);
  assert.deepEqual(data, [{
    phone: null, enquiry_type: "event", subject: "Rooftop jazz", message: "Every Friday on the terrace.",
    links: ["https://example.com/jazz"], event_date: "2030-01-10", event_time: "19:30:00", status: "new",
    area: { slug: "bandra" },
  }]);
  const after = await service.from("events").select("id", { count: "exact", head: true });
  assert.equal(after.count, before.count, "no event was created");
});

test("\"somewhere else\" stores no area; event details are dropped for non-events", async () => {
  const body = { ...valid(), type: "place", area: "elsewhere", event_date: "2030-01-10", event_time: "19:30" };
  assert.equal((await new Browser().post("/api/enquiries", body)).status, 201);
  const { data } = await service.from("enquiries").select("area_id, event_date, event_time").eq("email", body.email);
  assert.deepEqual(data, [{ area_id: null, event_date: null, event_time: null }]);
});

test("the honeypot field silently drops bot submissions", async () => {
  const body = { ...valid(), website: "http://spam.example" };
  const res = await new Browser().post("/api/enquiries", body);
  assert.equal(res.status, 201);
  const { data } = await service.from("enquiries").select("id").eq("email", body.email);
  assert.equal(data.length, 0);
});

test("more than 5 enquiries in 15 minutes from one client get 429", async () => {
  const b = new Browser();
  for (let i = 0; i < 5; i++) assert.equal((await b.post("/api/enquiries", valid())).status, 201);
  const blocked = await b.post("/api/enquiries", valid());
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, "rate_limited");
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);

  const { data } = await service.from("rate_limits").select("hits").like("key", "enquiry:ip:%");
  assert.equal(data.length, 1, "the counter is stored in the shared database table");
  assert.equal(data[0].hits, 6);
});

test(
  "a faked X-Forwarded-For / X-Real-IP header does not reset the limit",
  { skip: PROXY && PROXY !== "none" ? "TRUSTED_PROXY is set: forwarding headers are trusted by design" : false },
  async () => {
    const b = new Browser();
    for (let i = 0; i < 5; i++) assert.equal((await b.post("/api/enquiries", valid())).status, 201);
    for (const headers of [
      { "x-forwarded-for": "203.0.113.7" },
      { "x-real-ip": "198.51.100.9" },
      { "x-forwarded-for": "203.0.113.8, 10.0.0.1" },
    ]) {
      const res = await b.post("/api/enquiries", valid(), { headers });
      assert.equal(res.status, 429, JSON.stringify(headers));
    }
  },
);

test("visitors cannot read enquiries", async () => {
  const b = new Browser();
  assert.equal((await b.get("/api/enquiries")).status, 405);
  assert.equal((await b.get("/api/admin/enquiries")).status, 401);
});
