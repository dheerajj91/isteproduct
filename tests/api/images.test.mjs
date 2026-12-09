// Image storage: who may upload, type and size checks, URLs, and cleanup of
// replaced or unused images.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import {
  adminBrowser,
  cleanup,
  Browser,
  imageForm,
  removeContentFixtures,
  strangerBrowser,
  TEST_PREFIX,
  TINY_PNG,
  uid,
} from "./helpers.mjs";

let admin;
let stranger;
let place;
const uploaded = [];

before(async () => {
  await removeContentFixtures();
  admin = await adminBrowser();
  stranger = await strangerBrowser();
  const bandra = (await new Browser().get("/api/areas/bandra")).body.data;
  place = (
    await admin.post("/api/admin/places", {
      name: `${TEST_PREFIX}${uid()} gallery`,
      area_id: bandra.id,
      status: "published",
    })
  ).body.data;
});

after(async () => {
  // Delete through the API (as the admin) so images are cleaned up too.
  if (place) await admin.del(`/api/admin/places/${place.id}`);
  for (const path of uploaded) await admin.del(`/api/admin/images?path=${encodeURIComponent(path)}`);
  await cleanup();
});

const upload = (who, form) => who.req("POST", "/api/admin/images", { form });

test("visitors and non-admin accounts cannot upload", async () => {
  assert.equal((await upload(new Browser(), imageForm(TINY_PNG))).status, 401);
  assert.equal((await upload(stranger, imageForm(TINY_PNG))).status, 403);
});

test("the admin can upload an image and gets a working public URL", async () => {
  const res = await upload(admin, imageForm(TINY_PNG, { folder: "places" }));
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const { path, url, content_type } = res.body.data;
  uploaded.push(path);
  assert.match(path, /^places\/[0-9a-f-]{36}\.png$/);
  assert.equal(content_type, "image/png");

  const image = await fetch(url);
  assert.equal(image.status, 200, "public URL works without signing in");
  assert.equal(image.headers.get("content-type"), "image/png");

  const list = await admin.get("/api/admin/images?folder=places");
  assert.ok(list.body.data.some((i) => i.path === path));
});

test("file type is checked from the bytes, not the name or claimed type", async () => {
  const fake = imageForm(Buffer.from("<script>alert(1)</script>"), { name: "evil.png", type: "image/png" });
  assert.equal((await upload(admin, fake)).status, 415);
  const gif = imageForm(Buffer.from("GIF89a....."), { name: "a.gif", type: "image/gif" });
  assert.equal((await upload(admin, gif)).status, 415);
});

test("files over 5 MB, missing files and unknown folders are rejected", async () => {
  const big = Buffer.concat([TINY_PNG, Buffer.alloc(5 * 1024 * 1024)]);
  assert.equal((await upload(admin, imageForm(big))).status, 413);

  const noFile = new FormData();
  noFile.set("folder", "places");
  assert.equal((await upload(admin, noFile)).status, 400);

  assert.equal((await upload(admin, imageForm(TINY_PNG, { folder: "../secrets" }))).status, 400);
  assert.equal((await admin.post("/api/admin/images", { file: "x" })).status, 415);
});

test("an image in use cannot be deleted; replacing it deletes the old file", async () => {
  const first = (await upload(admin, imageForm(TINY_PNG))).body.data;
  const second = (await upload(admin, imageForm(TINY_PNG))).body.data;
  uploaded.push(second.path);

  const attached = await admin.patch(`/api/admin/places/${place.id}`, { image_path: first.path });
  assert.equal(attached.status, 200);
  assert.equal(attached.body.data.image_url, first.url);
  assert.equal((await new Browser().get(`/api/places/${place.id}`)).body.data.image_url, first.url);

  const inUse = await admin.del(`/api/admin/images?path=${encodeURIComponent(first.path)}`);
  assert.equal(inUse.status, 409);
  assert.deepEqual(inUse.body.error.details.used_by, [{ table: "places", id: place.id }]);

  await admin.patch(`/api/admin/places/${place.id}`, { image_path: second.path });
  assert.notEqual((await fetch(first.url)).status, 200, "replaced image was removed from storage");
  assert.equal((await fetch(second.url)).status, 200);
});

test("deleting content removes its now-unused image", async () => {
  const img = (await upload(admin, imageForm(TINY_PNG, { folder: "events" }))).body.data;
  const ev = await admin.post("/api/admin/events", {
    title: `${TEST_PREFIX}${uid()} with image`,
    start_time: new Date(Date.now() + 86_400_000).toISOString(),
    image_path: img.path,
  });
  assert.equal(ev.status, 201);
  assert.equal((await admin.del(`/api/admin/events/${ev.body.data.id}`)).status, 200);
  assert.notEqual((await fetch(img.url)).status, 200);
});

test("unused images can be deleted; invalid paths are rejected", async () => {
  const img = (await upload(admin, imageForm(TINY_PNG, { folder: "misc" }))).body.data;
  assert.equal((await admin.del(`/api/admin/images?path=${encodeURIComponent(img.path)}`)).status, 200);
  assert.equal((await admin.del(`/api/admin/images?path=${encodeURIComponent(img.path)}`)).status, 404);
  assert.equal((await admin.del("/api/admin/images?path=..%2F..%2Fetc")).status, 400);
  assert.equal((await stranger.del(`/api/admin/images?path=${encodeURIComponent(img.path)}`)).status, 403);
});
