// POST /api/enquiries: validation, abuse protection, and that visitors can
// never read enquiries back.

import assert from "node:assert/strict";
import { after, test } from "node:test";

import { Browser, service, uid } from "./helpers.mjs";

const cleanup = () => service.from("enquiries").delete().like("email", "%@apitest.example.com");
after(cleanup);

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

test("more than 5 enquiries in 15 minutes from one IP get 429", async () => {
  const b = new Browser();
  for (let i = 0; i < 5; i++) assert.equal((await b.post("/api/enquiries", valid())).status, 201);
  const blocked = await b.post("/api/enquiries", valid());
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, "rate_limited");
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
});

test("visitors cannot read enquiries", async () => {
  const b = new Browser();
  assert.equal((await b.get("/api/enquiries")).status, 405);
  assert.equal((await b.get("/api/admin/enquiries")).status, 401);
});
