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
    [{}, ["name", "email", "phone"]],
    [{ name: "   ", email: "a@b.co", phone: "+91 98765 43210" }, ["name"]],
    [{ ...valid(), email: "not-an-email" }, ["email"]],
    [{ ...valid(), email: "a b@c.de" }, ["email"]],
    [{ ...valid(), phone: "call me" }, ["phone"]],
    [{ ...valid(), phone: "12" }, ["phone"]],
    [{ ...valid(), name: "x".repeat(121) }, ["name"]],
    [{ ...valid(), name: 42 }, ["name"]],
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
  const huge = await new Browser().post("/api/enquiries", { ...valid(), name: "x".repeat(10_000) });
  assert.equal(huge.status, 413);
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
