// Rate limiting: who a request is counted as (TRUSTED_PROXY), the shared
// database store, and the two sign-in limits (per client, per account).
// Nothing here fakes a client IP to get around a limit.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import {
  clientIdFromHeaders,
  enquiryClientKey,
  loginAccountKey,
  loginClientKey,
  normaliseIp,
  parseTrustedProxy,
  UNTRUSTED_CLIENT,
} from "../../src/lib/api/rate-limit-keys.ts";
import { Browser, resetRateLimits, service } from "./helpers.mjs";

const PROXY = (process.env.TRUSTED_PROXY ?? "").trim().toLowerCase();
const headers = (h) => new Headers(h);

describe("client identification (unit)", () => {
  test("no trusted proxy: forwarding headers are ignored", () => {
    const none = parseTrustedProxy(undefined).proxy;
    assert.deepEqual(none, { kind: "none" });
    assert.equal(clientIdFromHeaders(headers({ "x-forwarded-for": "203.0.113.7" }), none), UNTRUSTED_CLIENT);
    assert.equal(clientIdFromHeaders(headers({ "x-real-ip": "203.0.113.7" }), none), UNTRUSTED_CLIENT);
    assert.equal(clientIdFromHeaders(headers({}), none), UNTRUSTED_CLIENT);
  });

  test("vercel: the platform-written address is used", () => {
    const vercel = parseTrustedProxy("vercel").proxy;
    assert.equal(clientIdFromHeaders(headers({ "x-real-ip": "203.0.113.7" }), vercel), "203.0.113.7");
    assert.equal(clientIdFromHeaders(headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }), vercel), "198.51.100.1");
    assert.equal(clientIdFromHeaders(headers({ "x-real-ip": "not-an-ip" }), vercel), UNTRUSTED_CLIENT);
  });

  test("N own proxies: the address N places from the right; anything the client added is ignored", () => {
    const one = parseTrustedProxy("1").proxy;
    const two = parseTrustedProxy("2").proxy;
    // Client sent "1.1.1.1" itself; our single proxy appended the real address.
    assert.equal(clientIdFromHeaders(headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" }), one), "203.0.113.7");
    assert.equal(clientIdFromHeaders(headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.7, 10.0.0.2" }), two), "203.0.113.7");
    assert.equal(clientIdFromHeaders(headers({ "x-forwarded-for": "203.0.113.7" }), two), UNTRUSTED_CLIENT,
      "fewer entries than proxies: a proxy was skipped, trust nothing");
    assert.equal(clientIdFromHeaders(headers({ "x-real-ip": "203.0.113.7" }), one), UNTRUSTED_CLIENT,
      "X-Real-IP is not trusted in this mode");
  });

  test("invalid TRUSTED_PROXY values fall back to the strict mode with an error", () => {
    for (const bad of ["yes", "0", "10", "cloudflare"]) {
      const r = parseTrustedProxy(bad);
      assert.deepEqual(r.proxy, { kind: "none" }, bad);
      assert.ok(r.error, bad);
    }
  });

  test("addresses are normalised; IPv6 is grouped by /64", () => {
    assert.equal(normaliseIp(" 203.0.113.7 "), "203.0.113.7");
    assert.equal(normaliseIp("::ffff:203.0.113.7"), "203.0.113.7");
    assert.equal(normaliseIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
    assert.equal(normaliseIp("2001:DB8:1:2::1"), "2001:db8:1:2::/64");
    assert.equal(normaliseIp("[2001:db8:1:2::1]"), "2001:db8:1:2::/64");
    assert.equal(normaliseIp("2001:db8::1"), "2001:db8:0:0::/64");
    assert.equal(normaliseIp("::1"), "0:0:0:0::/64");
    assert.equal(normaliseIp("fe80::1%eth0"), "fe80:0:0:0::/64");
    assert.equal(normaliseIp("64:ff9b::203.0.113.7"), "64:ff9b:0:0::/64");
    assert.equal(normaliseIp("2001:db8:1:2:3:4:5:6"), normaliseIp("2001:db8:1:2:ffff::"), "same /64, same counter");
    for (const bad of ["", "unknown", "999.1.1.1", "1.2.3", "<script>", "2001:db8::g"]) {
      assert.equal(normaliseIp(bad), null, bad);
    }
  });

  test("keys never contain an email address", () => {
    const key = loginAccountKey(" Admin@Example.COM ");
    assert.match(key, /^login:acct:[0-9a-f]{64}$/);
    assert.equal(key, loginAccountKey("admin@example.com"), "case and spaces do not matter");
    assert.equal(loginClientKey("203.0.113.7"), "login:ip:203.0.113.7");
    assert.equal(enquiryClientKey(UNTRUSTED_CLIENT), "enquiry:ip:untrusted");
  });
});

describe("sign-in limits (server)", () => {
  before(resetRateLimits);
  after(resetRateLimits);

  test("more than 10 sign-in attempts from one client in 15 minutes get 429, even with faked IP headers", async () => {
    await resetRateLimits();
    const b = new Browser();
    // Empty bodies: counted by the client limit, but never sent to Supabase Auth.
    for (let i = 0; i < 10; i++) assert.equal((await b.post("/api/admin/login", {})).status, 400);
    const blocked = await b.post("/api/admin/login", {});
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, "rate_limited");
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);

    if (!PROXY || PROXY === "none") {
      for (const h of [{ "x-forwarded-for": "203.0.113.50" }, { "x-real-ip": "198.51.100.50" }]) {
        assert.equal((await b.post("/api/admin/login", {}, { headers: h })).status, 429, JSON.stringify(h));
      }
    }
  });

  test("an account with 10 recent attempts is locked for every client (per-account limit)", async () => {
    await resetRateLimits();
    const email = "locked-account@apitest.example.com";
    const { error } = await service.from("rate_limits").insert({
      key: loginAccountKey(email),
      hits: 10,
      reset_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });
    if (error) throw error;

    const res = await new Browser().post("/api/admin/login", { email, password: "anything" });
    assert.equal(res.status, 429, "refused before the password is even checked");
    assert.equal(res.body.error.code, "rate_limited");

    const other = await new Browser().post("/api/admin/login", { email: "other@apitest.example.com", password: "x" });
    assert.equal(other.status, 401, "other accounts are not affected");
  });

  test("visitors cannot read or change the counters through the Data API", async () => {
    const anon = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rate_limits?select=key`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    });
    assert.ok([401, 403, 404].includes(anon.status), `anon read: ${anon.status}`);
    const rpc = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/rate_limit_hit`, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "content-type": "application/json" },
      body: JSON.stringify({ p_key: "x", p_max: 1, p_window_seconds: 60 }),
    });
    assert.ok([401, 403, 404].includes(rpc.status), `anon rpc: ${rpc.status}`);
  });
});
