// Shared helpers for the API tests (node:test, no extra dependencies).
//
// The tests call the running Next.js dev server over HTTP, against the LOCAL
// Supabase stack. Run:  npm run dev   then   npm run test:api
//
// Fixtures: a temporary admin account (only if no admin exists yet), a
// temporary non-admin account, and content whose slugs start with
// "zz-apitest-". All are removed at the end of each test file.

import { randomBytes } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

export const BASE = process.env.API_BASE_URL ?? "http://localhost:3000";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  throw new Error("Supabase env vars missing. Run the tests with: npm run test:api");
}
if (!["127.0.0.1", "localhost"].includes(new URL(SUPABASE_URL).hostname)) {
  throw new Error("The API tests only run against the local Supabase stack.");
}

export const uid = () => randomBytes(4).toString("hex");
export const TEST_PREFIX = "zz-apitest-";

/** Service-role client: used ONLY by the tests to create/remove fixtures. */
export const service = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/**
 * Rate limits (src/lib/api/rate-limit.ts) are shared counters in the LOCAL
 * database. The tests do not fake client IP headers to get a fresh counter
 * (the server ignores them unless TRUSTED_PROXY says a proxy wrote them).
 * Instead they clear the login and enquiry counters before tests that send
 * many requests. Only counters are removed, never content.
 */
export async function resetRateLimits() {
  for (const prefix of ["login:", "enquiry:"]) {
    const { error } = await service.from("rate_limits").delete().like("key", `${prefix}%`);
    if (error) throw error;
  }
}

/** A tiny HTTP client with its own cookie jar, like one browser. */
export class Browser {
  constructor() {
    this.cookies = new Map();
  }

  cookieHeader() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  storeCookies(response) {
    for (const line of response.headers.getSetCookie()) {
      const [pair, ...attrs] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expired = attrs.some((a) => /^\s*max-age=0\s*$/i.test(a)) || value === "";
      if (expired) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  /** Request helper. Returns { status, body, headers }. */
  async req(method, path, { json, form, headers = {} } = {}) {
    const init = { method, headers: { ...headers } };
    if (this.cookies.size) init.headers.cookie = this.cookieHeader();
    if (json !== undefined) {
      init.headers["content-type"] = "application/json";
      init.body = JSON.stringify(json);
    }
    if (form !== undefined) init.body = form;

    const response = await fetch(BASE + path, init);
    this.storeCookies(response);
    const text = await response.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: response.status, body, headers: response.headers };
  }

  get = (path, opts) => this.req("GET", path, opts);
  post = (path, json, opts) => this.req("POST", path, { json, ...opts });
  patch = (path, json, opts) => this.req("PATCH", path, { json, ...opts });
  del = (path, opts) => this.req("DELETE", path, opts);
}

async function createUser(prefix) {
  const email = `${prefix}${uid()}@example.com`;
  const password = `pw-${randomBytes(12).toString("hex")}`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  return { id: data.user.id, email, password };
}

async function deleteUser(id) {
  const { error } = await service.auth.admin.deleteUser(id);
  if (error) console.warn("could not delete test user", id, error.message);
}

/** Removes leftovers from an earlier test run that crashed. */
async function removeStaleTestUsers() {
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) {
    if (u.email?.startsWith("api-test-")) await deleteUser(u.id);
  }
}

// Users created by this test file, removed by cleanup().
const createdUserIds = [];
let adminCredentials = null;

/**
 * Admin credentials for the tests. If no admin exists yet, a temporary one is
 * created (once per test file) and deleted by cleanup(). If the real local
 * admin already exists, set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD.
 */
export async function getAdmin() {
  if (adminCredentials) return adminCredentials;
  await removeStaleTestUsers();
  const { data: existing, error } = await service.from("profiles").select("id").maybeSingle();
  if (error) throw error;

  if (existing) {
    const email = process.env.TEST_ADMIN_EMAIL;
    const password = process.env.TEST_ADMIN_PASSWORD;
    if (!email || !password) {
      throw new Error(
        "An admin already exists. Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD to that account to run the admin tests.",
      );
    }
    adminCredentials = { email, password };
    return adminCredentials;
  }

  const user = await createUser("api-test-admin-");
  createdUserIds.push(user.id);
  const { error: profileError } = await service.from("profiles").insert({ id: user.id, display_name: "API Test Admin" });
  if (profileError) throw profileError;
  adminCredentials = user;
  return user;
}

/** A signed-in account that is NOT the admin. Deleted by cleanup(). */
export async function getStranger() {
  const user = await createUser("api-test-stranger-");
  createdUserIds.push(user.id);
  return user;
}

/**
 * Call once per test file:  after(cleanup)
 * Removes the content fixtures and every user this file created.
 */
export async function cleanup() {
  await removeContentFixtures();
  for (const id of createdUserIds.splice(0)) await deleteUser(id);
  adminCredentials = null;
}

/** A Browser signed in as the admin through POST /api/admin/login. */
export async function adminBrowser() {
  const admin = await getAdmin();
  await resetRateLimits();
  const b = new Browser();
  const res = await b.post("/api/admin/login", { email: admin.email, password: admin.password });
  if (res.status !== 200) throw new Error(`Admin login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return b;
}

/**
 * A supabase-js client signed in directly (not through the API) as `user`.
 * Used to call database functions the way a signed-in caller could, to test
 * what Row Level Security and the functions themselves allow.
 */
export async function signedInClient(user) {
  const client = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw error;
  return client;
}

/**
 * A Browser holding a real Supabase session cookie for a NON-admin account.
 * (Our login endpoint refuses non-admins, so the cookie is made with
 * @supabase/ssr directly, exactly as a browser client would store it.)
 */
export async function strangerBrowser() {
  const stranger = await getStranger();
  const b = new Browser();
  const supabase = createServerClient(SUPABASE_URL, ANON_KEY, {
    cookies: {
      getAll: () => [...b.cookies].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => (value ? b.cookies.set(name, value) : b.cookies.delete(name))),
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email: stranger.email, password: stranger.password });
  if (error) throw error;
  return b;
}

/** Removes every content fixture (slug starts with zz-apitest-). */
export async function removeContentFixtures() {
  for (const table of ["events", "stories", "places", "categories"]) {
    await service.from(table).delete().like("slug", `${TEST_PREFIX}%`);
  }
  await service.from("alerts").delete().like("title", `${TEST_PREFIX}%`);
  // Topics last: stories/alerts that use them are gone by now.
  await service.from("topics").delete().like("slug", `${TEST_PREFIX}%`);
  await service.from("enquiries").delete().like("email", "%@apitest.example.com");
}

/** A valid 1x1 PNG. */
export const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

export function imageForm(bytes, { folder = "places", name = "photo.png", type = "image/png" } = {}) {
  const form = new FormData();
  form.set("folder", folder);
  form.set("file", new Blob([bytes], { type }), name);
  return form;
}

export const days = (n) => new Date(Date.now() + n * 86_400_000).toISOString();
