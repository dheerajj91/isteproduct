# Mumbai Local API

The backend for Mumbai Local. Every endpoint is a Next.js Route Handler under `/api` and returns JSON.

- **Local base URL**: `http://localhost:3000` (run `npm run dev`).
- **From React code in this app**, call relative URLs such as `fetch("/api/places")`.
- **Database rules**: Row Level Security is always on, so the API can only return what the database allows. See [`database.md`](database.md).

## Contents

1. [Conventions](#conventions): response shape, errors, pagination, dates, images
2. [Public endpoints](#public-endpoints): no sign-in needed
3. [Enquiry form](#enquiry-form)
4. [Admin authentication](#admin-authentication)
5. [Admin content endpoints](#admin-content-endpoints)
6. [Admin images](#admin-images)
7. [Admin enquiries](#admin-enquiries)
8. [Quick reference](#quick-reference)

---

## Conventions

### Response shape

Success:

```json
{ "data": { } }
```

Lists also carry `meta`:

```json
{ "data": [ ], "meta": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 } }
```

Error:

```json
{ "error": { "code": "validation_failed", "message": "Please correct the highlighted fields.", "details": { "fields": { "email": "Enter a valid email address." } } } }
```

`details` is only present when there is something useful in it.
- **Form errors**: `details.fields` maps each field name to a message you can show next to that field.
- **Bad query parameters**: `details.param` names the parameter.

### Error codes

| HTTP | `code` | When |
| --- | --- | --- |
| 400 | `invalid_request` | Bad query parameter or URL id, invalid JSON, page past the end |
| 400 | `validation_failed` | Body fields fail the rules. See `details.fields` |
| 401 | `unauthorized` | Admin endpoint called while signed out, or wrong login |
| 403 | `forbidden` | Signed in, but not the administrator. Also returned for cross-site requests |
| 404 | `not_found` | No such record, or it is not published |
| 405 | (no body) | Method not supported, e.g. `GET /api/enquiries`, or `POST`/`DELETE` on areas |
| 409 | `conflict` | Duplicate slug, a reference to a missing record, or an image still in use |
| 413 | `payload_too_large` | Body or image too big |
| 415 | `unsupported_media_type` | Wrong `Content-Type`, or a file that is not a JPEG/PNG/WebP/AVIF image |
| 429 | `rate_limited` | Too many requests. See the `Retry-After` header (seconds) |
| 500 | `server_error` | Unexpected failure. Details are logged on the server, never sent to the client |

### Pagination

List endpoints accept:
- `?page=`: starts at 1.
- `?limit=`: default 20, max 50. Admin lists default to 50, max 100.

`meta.total` is the number of matching records. Asking for a page after the last one returns `400`. An empty list on page 1 is `200` with `data: []`.

### Slugs and ids

- **Ids** are UUIDs.
- **Slugs** are lowercase words joined by hyphens, e.g. `fort-kala-ghoda`. They are unique within each type.
- **Detail endpoints:** `/api/places/:id` and `/api/events/:id` accept either the id or the slug.

### Dates

- **Responses:** dates are ISO 8601 in UTC, e.g. `2026-12-20T13:30:00+00:00`. Convert to IST (`Asia/Kolkata`) for display.
- **Requests:** send dates with a time zone, e.g. `2026-12-20T19:00:00+05:30`.

### Images

- **Public responses** include full URLs: `image_url` (areas, places, events) and `cover_image_url` (stories).
- **No image:** the URL is `null`.
- **Viewing:** images are publicly readable, so the URL can go straight into an `<img>` tag.
- **Using `next/image`:** add the Supabase host to `images.remotePatterns` in `next.config.ts`. Locally that is `127.0.0.1:54321`, path `/storage/v1/object/public/media/**`. This is a config change on the frontend side.

### Text search

The `q` parameter:
- **Matching:** case-insensitive, matches anywhere in the text.
- **Cleaning:** punctuation other than `' & . -` is ignored.
- **Length:** max 100 characters.

---

## Public endpoints

No authentication. These endpoints only ever return **published** content, plus alerts that have not expired. Drafts, archived items, enquiries and admin data are never returned.

### `GET /api/areas`

The eight areas, in map order.

```json
{
  "data": [
    {
      "id": "5bd02db5-e46c-4e86-8469-5d52e45f0dd7",
      "name": "Colaba",
      "slug": "colaba",
      "description": "Causeway bargains, Gateway of India at sunrise and chai at a corner Irani cafe.",
      "display_order": 1,
      "image_url": null
    }
  ]
}
```

The slugs are `colaba`, `fort-kala-ghoda`, `bandra`, `juhu`, `andheri`, `dadar`, `lower-parel` and `powai`.

### `GET /api/areas/:slug`

One area, e.g. `/api/areas/bandra`. The response has the same fields as above, as a single object in `data`.

| Errors | |
| --- | --- |
| `400` | Slug has an invalid format |
| `404` | No such area |

### `GET /api/categories`

Categories, for filter menus, sorted by name.

| Query | Description |
| --- | --- |
| `type` | `place` or `event` (optional) |

```json
{ "data": [ { "id": "88a3…", "name": "Cafes", "slug": "cafes", "category_type": "place" } ] }
```

### `GET /api/places`

Published places, sorted by name.

| Query | Description |
| --- | --- |
| `area` | Area slug, e.g. `bandra` (`400` if unknown) |
| `category` | Place category slug (`400` if unknown) |
| `q` | Text search in name, description and address |
| `page`, `limit` | Pagination |

```json
{
  "data": [
    {
      "id": "a7d52511-8f1c-40a3-a75a-1a2591e7e550",
      "name": "Chai Stop",
      "slug": "chai-stop",
      "description": "Cutting chai.",
      "address": "Hill Road",
      "price_range": "Under ₹200",
      "noise_level": "buzzy",
      "open_late_note": null,
      "wifi": true,
      "plugs": null,
      "pet_friendly": false,
      "step_free": null,
      "created_at": "2026-12-08T21:56:13.433653+00:00",
      "updated_at": "2026-12-08T21:56:13.433653+00:00",
      "area": { "id": "0492f49e-…", "name": "Bandra", "slug": "bandra" },
      "image_url": "http://127.0.0.1:54321/storage/v1/object/public/media/places/5b357fe4-….png",
      "categories": [ { "id": "88a38a86-…", "name": "Cafes", "slug": "cafes" } ]
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

**Place details.** These seven fields are optional. `null` always means **not known**. It never means "no".

| Field | Values |
| --- | --- |
| `price_range` | `"Free"`, `"Under ₹200"`, `"₹200-500"`, `"₹500+"` or `null` |
| `noise_level` | `"quiet"`, `"buzzy"`, `"loud"` or `null` |
| `open_late_note` | Short text when the place is open late, e.g. `"till 1am"`. `null` = not open late, or not known |
| `wifi`, `plugs`, `pet_friendly`, `step_free` | `true`, `false` or `null` |

### `GET /api/places/:id`

One published place, by id **or** slug. The response has the same fields as a list item.

| Errors | |
| --- | --- |
| `400` | Neither a valid id nor a valid slug |
| `404` | Not found, or not published |

### `GET /api/events`

Published events, soonest first. By default, events that have **already finished** are left out. An event counts as finished when it has ended or, if it has no end time, when it has started.

| Query | Description |
| --- | --- |
| `area` | Area slug |
| `category` | Event category slug |
| `q` | Text search in title and description |
| `from`, `to` | Only events starting in this range. `2026-12-31` or `2026-12-31T18:00:00+05:30`. A bare date means midnight UTC |
| `include_past` | `true` to include finished events |
| `page`, `limit` | Pagination |

```json
{
  "data": [
    {
      "id": "803fed4b-8f26-488e-8c10-bed5f6ccab13",
      "title": "Open Mic",
      "slug": "open-mic",
      "description": null,
      "start_time": "2026-12-20T13:30:00+00:00",
      "end_time": "2026-12-20T16:30:00+00:00",
      "ticket_url": "https://tickets.example.com/open-mic",
      "created_at": "2026-12-08T21:56:13.556997+00:00",
      "updated_at": "2026-12-08T21:56:13.556997+00:00",
      "area": { "id": "0492f49e-…", "name": "Bandra", "slug": "bandra" },
      "venue": { "id": "a7d52511-…", "name": "Chai Stop", "slug": "chai-stop", "address": "Hill Road" },
      "image_url": null,
      "categories": [ { "id": "26995636-…", "name": "Live music", "slug": "live-music" } ]
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

- **`area`** is `null` when the event has no area.
- **`venue`** is `null` when the event has no venue, or when the venue place is not published.

### `GET /api/events/:id`

One published event, by id **or** slug. Past events are included. The response has the same fields as a list item.

### `GET /api/stories`

Published stories, newest first. The list leaves out the full `content`.

| Query | Description |
| --- | --- |
| `area` | Area slug |
| `q` | Text search in title and excerpt |
| `page`, `limit` | Pagination |

```json
{
  "data": [
    {
      "id": "7b66a44b-295e-46d2-9051-0b0c491ff438",
      "title": "Monsoon walk",
      "slug": "monsoon-walk",
      "excerpt": "A wet walk.",
      "published_at": "2026-12-08T21:56:13.680769+00:00",
      "updated_at": "2026-12-08T21:56:13.680769+00:00",
      "area": { "id": "0492f49e-…", "name": "Bandra", "slug": "bandra" },
      "cover_image_url": null
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

### `GET /api/stories/:slug`

One published story. It has the same fields as a list item, plus `content`.

`content` is **Markdown**. Render it with a Markdown library that sanitises HTML, so it never goes in as raw HTML.

### `GET /api/alerts`

Live alerts: published, and either without an expiry or not yet expired. Most severe first (`critical`, `warning`, `info`), then newest. Returns at most 50.

| Query | Description |
| --- | --- |
| `area` | Area slug. Returns that area's alerts **plus** city-wide alerts (`area: null`) |

```json
{
  "data": [
    {
      "id": "82ee0923-bcf8-4383-9aef-b3d3ccce19f6",
      "title": "Harbour line delay",
      "message": "Trains 15 min late.",
      "severity": "warning",
      "expires_at": "2026-12-31T17:30:00+00:00",
      "created_at": "2026-12-08T21:56:13.775327+00:00",
      "updated_at": "2026-12-08T21:56:13.775327+00:00",
      "area": null
    }
  ]
}
```

### `GET /api/search`

Searches published areas, places, events and stories at once.

| Query | Description |
| --- | --- |
| `q` | **Required**, 2 to 100 characters |
| `type` | Only one kind: `areas`, `places`, `events` or `stories` |
| `limit` | Results **per kind**, 1 to 20 (default 5) |

The search covers:
- **Areas:** name and description.
- **Places:** name, description and address.
- **Events:** title and description. Past events are included.
- **Stories:** title, excerpt and content.

```json
{
  "data": {
    "areas":   [ { "id": "…", "name": "Colaba", "slug": "colaba", "description": "…", "display_order": 1, "image_url": null } ],
    "places":  [ { "…": "same fields as /api/places" } ],
    "events":  [],
    "stories": []
  },
  "meta": { "q": "chai", "limit": 5 }
}
```

---

## Enquiry form

### `POST /api/enquiries`

Sends a visitor enquiry or **suggestion** ("Spot something?" form at `/submit`). No sign-in needed.

Visitors can only suggest: the suggestion is stored as an enquiry, an editor reviews it in the CMS
(`/admin/enquiries`) and alone decides whether to create a place, event or story. Nothing is created
or published automatically.

**Request**: `Content-Type: application/json`, max 16 KB.

```json
{
  "name": "Asha Rao", "email": "asha@example.com", "phone": "",
  "type": "event", "subject": "Rooftop jazz", "message": "Every Friday on the terrace.",
  "links": ["https://example.com/jazz"], "area": "bandra",
  "event_date": "2026-12-20", "event_time": "19:30",
  "website": ""
}
```

| Field | Rules |
| --- | --- |
| `name` | Required, 1 to 120 characters (trimmed) |
| `email` | Required, valid email, max 254 characters. Stored in lowercase |
| `phone` | Optional (empty = none). Digits, spaces, `( ) -`, optional leading `+`. 7 to 20 characters, starting and ending with a digit, e.g. `+91 98765 43210`, `022 2345 6789` |
| `type` | Optional: `place`, `event`, `news` or `other` (default) |
| `subject` | Optional, max 160 characters (the form's "Title") |
| `message` | Optional, max 2000 characters (the form's "Description") |
| `links` | Optional list of 0 to 3 `http(s)://` links |
| `area` | Optional area slug (`400` if unknown), or `elsewhere` / empty for none |
| `event_date`, `event_time` | Optional, `2026-12-20` and `19:30`. Stored only when `type` is `event` |
| `website` | **Honeypot**. Render it as a hidden field that people never fill in (e.g. visually hidden, `tabindex="-1"`, `autocomplete="off"`). If it is filled in, the API answers `201` but stores nothing |

**Response `201`**

```json
{ "data": { "received": true } }
```

**Errors**

| Status | Reason |
| --- | --- |
| `400 validation_failed` | Field errors. Show `error.details.fields.<field>` next to each input |
| `400 invalid_request` | Body is not a JSON object |
| `413` | Body over 16 KB |
| `415` | Not sent as JSON |
| `429 rate_limited` | More than **5 submissions per 15 minutes** from one client (see [Rate limiting](#rate-limiting)). Show "please try again later" |

Nothing about stored enquiries is ever returned. `GET /api/enquiries` is `405`. Only the administrator can read enquiries, through `/api/admin/enquiries`.

**Example (frontend)**

```ts
const res = await fetch("/api/enquiries", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name, email, phone, type, subject, message, links, area, event_date, event_time, website }),
});
const json = await res.json();
if (!res.ok) {
  // json.error.details?.fields → per-field messages; json.error.message → general message
}
```

---

## Admin authentication

There is exactly **one administrator**. There is no sign-up endpoint and there are no visitor or editor accounts. The developer creates the admin account (see [Manual setup](#manual-setup)).

How sessions work:
- **Login:** the session lives in cookies set by `POST /api/admin/login` (`sb-<project>-auth-token`, split into `.0`, `.1`... when long). Their flags (`src/lib/supabase/cookie-options.ts`):
  - **`HttpOnly`**: page JavaScript cannot read them, so an XSS bug cannot steal the session. Browser code must therefore never use the Supabase client for admin work; it calls `/api/admin/...`.
  - **`Secure`** in production (HTTPS only). Off in `npm run dev` so http://localhost works. For a production build served over plain HTTP on your own machine only, set `AUTH_COOKIE_SECURE=false`.
  - **`SameSite=Lax`**, `Path=/`.
  - **`Max-Age` 7 days**, renewed on every refresh: after 7 days without using the CMS, the admin signs in again.
- **Same app:** in the browser, the cookies are sent automatically with every `fetch` to `/api/...`.
- **Different origin:** a frontend on another origin would need `credentials: "include"`. This is not set up, and not needed while both run in the same Next.js app.
- **Refresh:** sessions are refreshed automatically on each admin page request, and the new cookies get the same flags.
- **Framing:** `/admin` pages send `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY`, so no other site can show them in a frame (clickjacking). Every response sends `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`; production adds `Strict-Transport-Security: max-age=31536000`. Set in `next.config.ts`.

Every endpoint under `/api/admin/` (except `login` and `logout`) checks, on the server, on every request, that:
1. The session is valid. Otherwise **`401 unauthorized`**.
2. The user is the administrator. Otherwise **`403 forbidden`**.

On top of that, the database's Row Level Security blocks every write by anyone but the admin. `POST`, `PATCH` and `DELETE` requests whose `Origin` header names another website are refused with `403`.

### `POST /api/admin/login`

```json
{ "email": "admin@example.com", "password": "…" }
```

**Response `200`**: also sets the session cookies.

```json
{
  "data": {
    "user": { "id": "53d13ea0-…", "email": "admin@example.com" },
    "profile": { "id": "53d13ea0-…", "display_name": "Site Admin" },
    "session_expires_at": 1765238400
  }
}
```

| Errors | |
| --- | --- |
| `400` | Email or password missing |
| `401` | Wrong email or password. The message is the same for both |
| `403` | Valid account, but not the administrator. No session is kept |
| `429` | More than 10 attempts per 15 minutes from one client, or for one email address from anywhere. A successful admin sign-in clears that account's count. See [Rate limiting](#rate-limiting) |

### `POST /api/admin/logout`

Ends the session on this device and clears the cookies. No body. Returns `200` even when already signed out.

```json
{ "data": { "signed_out": true } }
```

### `GET /api/admin/me`

Who is signed in. Use it to guard admin screens.

| Status | Meaning |
| --- | --- |
| `200` | Signed in as the admin. Same `data` as the login response (minus `session_expires_at`) |
| `401` | Not signed in. Send them to the login screen |
| `403` | Signed in, but not the administrator |

---

## Admin content endpoints

These are admin only. They see **every status** (draft, published, archived).

| Resource | List / create | One item | Notes |
| --- | --- | --- | --- |
| Places | `GET` `POST` `/api/admin/places` | `GET` `PATCH` `DELETE` `/api/admin/places/:id` | Tagged with place categories |
| Events | `GET` `POST` `/api/admin/events` | `GET` `PATCH` `DELETE` `/api/admin/events/:id` | Tagged with event categories |
| Stories | `GET` `POST` `/api/admin/stories` | `GET` `PATCH` `DELETE` `/api/admin/stories/:id` | |
| Alerts | `GET` `POST` `/api/admin/alerts` | `GET` `PATCH` `DELETE` `/api/admin/alerts/:id` | |
| Categories | `GET` `POST` `/api/admin/categories` | `GET` `PATCH` `DELETE` `/api/admin/categories/:id` | Deleting untags everything using it |
| Areas | `GET` `/api/admin/areas` | `GET` `PATCH` `/api/admin/areas/:id` | The 8 areas are fixed. No create or delete (`405`). Slugs cannot change |

`:id` must be a UUID (`400` otherwise).

### List: `GET /api/admin/<resource>`

| Query | Applies to | Description |
| --- | --- | --- |
| `status` | places, events, stories, alerts | `draft`, `published` or `archived` |
| `area` | places, events, stories, alerts | Area slug |
| `type` | categories | `place` or `event` |
| `q` | all | Text search |
| `page`, `limit` | all | Default 50, max 100 |

Sorting:
- **Places, stories and alerts:** last updated first.
- **Events:** latest `start_time` first.
- **Categories:** by name.
- **Areas:** map order.

### Response fields (admin)

Admin responses return **every column** of the record, including:
- `status`.
- `image_path` / `cover_image_path`, which are storage paths.
- `author_id` (stories).
- `area_id`, `venue_id`.

Each record also includes:
- `area`: `{ id, name, slug }`.
- `image_url` / `cover_image_url`: the full public URL.
- `categories`: a list (places and events).
- `venue`: `{ id, name, slug, status }` (events).

Example (`POST /api/admin/places` → `201`):

```json
{
  "data": {
    "id": "a7d52511-8f1c-40a3-a75a-1a2591e7e550",
    "area_id": "0492f49e-3455-4463-a360-eb78e0ef5f94",
    "name": "Chai Stop",
    "slug": "chai-stop",
    "description": "Cutting chai.",
    "address": "Hill Road",
    "price_range": "Under ₹200",
    "noise_level": null,
    "open_late_note": null,
    "wifi": true,
    "plugs": null,
    "pet_friendly": null,
    "step_free": null,
    "image_path": "places/5b357fe4-c71b-4f14-8284-cc9e71c5f2d2.png",
    "status": "draft",
    "created_at": "2026-12-08T21:56:13.433653+00:00",
    "updated_at": "2026-12-08T21:56:13.433653+00:00",
    "area": { "id": "0492f49e-…", "name": "Bandra", "slug": "bandra" },
    "image_url": "http://127.0.0.1:54321/storage/v1/object/public/media/places/5b357fe4-….png",
    "categories": [ { "id": "88a38a86-…", "name": "Cafes", "slug": "cafes" } ]
  }
}
```

### Create: `POST /api/admin/<resource>`

JSON body with the fields below.
- **Unknown fields** are rejected with `400`, so a typo never goes unnoticed.
- **`slug`** is optional. If you leave it out, it is built from the name or title, e.g. "Chai Stop" becomes `chai-stop`.
- **`status`** defaults to `draft`.

Returns **`201`** with the full record.

**Places and events** with `category_ids`: the record and its categories are saved in **one database transaction** (`admin_save_tagged_item`, migration 004). If any part fails, nothing is saved: there is never a new place without its categories, or an edited place that lost its old categories.

### Edit: `PATCH /api/admin/<resource>/:id`

Send **only the fields to change**, at least one. Returns `200` with the full, updated record, or `404` if the id does not exist.

**Publishing workflow**: all of it is done with `PATCH`, using the `status` field:

| Action | Body |
| --- | --- |
| Publish | `{ "status": "published" }` |
| Unpublish (back to draft) | `{ "status": "draft" }` |
| Archive (hidden from the public, kept for the admin) | `{ "status": "archived" }` |

- **Stories:** `published_at` is set automatically the first time a story is published, and kept afterwards.
- **Alerts:** an alert also disappears from the public once `expires_at` has passed.

### Delete: `DELETE /api/admin/<resource>/:id`

Returns `200`, or `404` if it does not exist. Deleting content also removes its image from storage, unless other content uses the same image.

```json
{ "data": { "id": "803fed4b-8f26-488e-8c10-bed5f6ccab13", "deleted": true } }
```

Deletion is permanent. Use `archived` to hide something without losing it.

### Fields

Notation:
- **"Required"** means required on create.
- **"nullable"** means you can send `null` (or `""`) to clear the field.
- **`image_path`** must be a `path` returned by [`POST /api/admin/images`](#admin-images).

**Places**

| Field | Type | Rules |
| --- | --- | --- |
| `area_id` | uuid | Required. An id from `/api/areas` |
| `name` | text | Required, 1 to 160 |
| `slug` | slug | Optional on create, unique |
| `description` | text | Nullable, max 5000 |
| `address` | text | Nullable, max 300 |
| `price_range` | `Free` `Under ₹200` `₹200-500` `₹500+` | Nullable. `null` = not known |
| `noise_level` | `quiet` `buzzy` `loud` | Nullable. `null` = not known |
| `open_late_note` | text | Nullable, max 200. Only when open late |
| `wifi` | boolean | Nullable. `true`, `false`, or `null` = not known |
| `plugs` | boolean | Nullable, as `wifi` |
| `pet_friendly` | boolean | Nullable, as `wifi` |
| `step_free` | boolean | Nullable, as `wifi` |
| `image_path` | image path | Nullable |
| `status` | `draft` `published` `archived` | Default `draft` |
| `category_ids` | uuid[] | Optional, max 20. **Replaces** all tags. Must be **place** categories. `[]` removes all |

**Events**

| Field | Type | Rules |
| --- | --- | --- |
| `title` | text | Required, 1 to 160 |
| `slug` | slug | Optional on create, unique |
| `start_time` | date-time | Required, with time zone |
| `end_time` | date-time | Nullable. Must not be before `start_time` |
| `area_id` | uuid | Nullable |
| `venue_id` | uuid | Nullable. The id of a place |
| `description` | text | Nullable, max 5000 |
| `ticket_url` | URL | Nullable. Must be `http://` or `https://` |
| `image_path` | image path | Nullable |
| `status` | enum | Default `draft` |
| `category_ids` | uuid[] | As for places, but **event** categories |

**Stories**

| Field | Type | Rules |
| --- | --- | --- |
| `title` | text | Required, 1 to 200 |
| `slug` | slug | Optional on create, unique |
| `excerpt` | text | Nullable, max 500 |
| `content` | Markdown | Default `""` |
| `area_id` | uuid | Nullable |
| `cover_image_path` | image path | Nullable |
| `status` | enum | Default `draft` |

`author_id` and `published_at` are filled in by the database and cannot be edited.

**Alerts**

| Field | Type | Rules |
| --- | --- | --- |
| `title` | text | Required, 1 to 160 |
| `message` | text | Required, 1 to 1000 |
| `severity` | `info` `warning` `critical` | Default `info` |
| `area_id` | uuid | Nullable. `null` means city-wide |
| `expires_at` | date-time | Nullable. `null` means it never expires |
| `status` | enum | Default `draft` |

**Categories**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required, 1 to 60 |
| `slug` | slug | Optional on create, unique |
| `category_type` | `place` or `event` | Required. Changing it fails with `409` while the category is in use |

**Areas** (`PATCH` only)

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | 1 to 80 |
| `description` | text | Nullable, max 2000 |
| `image_path` | image path | Nullable |
| `display_order` | integer | Map order |

### Admin content errors

| Status | When |
| --- | --- |
| `400 validation_failed` | Field errors in `details.fields`, unknown fields, empty `PATCH`, or a database rule such as `end_time` before `start_time` |
| `400 invalid_request` | Bad `:id` or query parameter |
| `404` | No record with that id |
| `409 conflict` | Slug already used, `area_id`/`venue_id` that does not exist, or the record is still referenced |
| `401` / `403` | Not signed in / not the admin |

---

## Admin images

Images are stored in the public `media` bucket. Only the admin can upload, list or delete. Anyone can view an image by its URL.

To set an image on a piece of content:
1. `POST /api/admin/images` → get the `path`.
2. `PATCH` the content with `{ "image_path": path }` (stories: `cover_image_path`).
3. When an image is replaced or its content is deleted, the old file is removed automatically, as long as nothing else uses it.

### `POST /api/admin/images`

`multipart/form-data` with these fields:

| Field | Description |
| --- | --- |
| `file` | The image. **JPEG, PNG, WebP or AVIF**, max **5 MB**. The type is checked from the file's bytes, not its name |
| `folder` | `places`, `events`, `stories`, `areas` or `misc` (default `misc`) |

**Response `201`**

```json
{
  "data": {
    "path": "places/5b357fe4-c71b-4f14-8284-cc9e71c5f2d2.png",
    "url": "http://127.0.0.1:54321/storage/v1/object/public/media/places/5b357fe4-c71b-4f14-8284-cc9e71c5f2d2.png",
    "content_type": "image/png",
    "size": 68
  }
}
```

| Errors | |
| --- | --- |
| `400` | No file, or unknown folder |
| `413` | Over 5 MB |
| `415` | Not multipart, or not one of the four image types |

```ts
const form = new FormData();
form.set("file", fileInput.files[0]);
form.set("folder", "places");
const res = await fetch("/api/admin/images", { method: "POST", body: form }); // do not set Content-Type yourself
```

### `GET /api/admin/images?folder=places`

Uploaded images in one folder, newest first. `folder` is required. Supports `page` and `limit`.
- **Item fields:** `path`, `url`, `size`, `content_type`, `created_at`.
- **Total:** storage cannot count files, so `meta.total` is the number on this page and `total_pages` is `null`.

### `DELETE /api/admin/images?path=places/abc.png`

Deletes an unused image.

| Status | Meaning |
| --- | --- |
| `200` | `{ "data": { "path": "…", "deleted": true } }` |
| `400` | Invalid path |
| `404` | No such image |
| `409` | Still used by content. `details.used_by` lists `[{ "table": "places", "id": "…" }]` |

---

## Admin enquiries

### `GET /api/admin/enquiries`

Submitted enquiries, newest first. Supports `page` and `limit` (default 50, max 100). Enquiries are read-only: they cannot be edited or deleted through the API.

```json
{
  "data": [
    { "id": "…", "name": "Asha Rao", "email": "asha@example.com", "phone": "+91 98765 43210", "created_at": "2026-12-08T21:56:13+00:00" }
  ],
  "meta": { "page": 1, "limit": 50, "total": 1, "total_pages": 1 }
}
```

Enquiries contain personal data. Show them only on authenticated admin screens.

---

## Quick reference

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/areas` · `/api/areas/:slug` | Public |
| GET | `/api/categories` | Public |
| GET | `/api/places` · `/api/places/:idOrSlug` | Public |
| GET | `/api/events` · `/api/events/:idOrSlug` | Public |
| GET | `/api/stories` · `/api/stories/:slug` | Public |
| GET | `/api/alerts` | Public |
| GET | `/api/search?q=` | Public |
| POST | `/api/enquiries` | Public, rate-limited |
| POST | `/api/admin/login` · `/api/admin/logout` | Public |
| GET | `/api/admin/me` | Admin |
| GET POST | `/api/admin/{places,events,stories,alerts,categories}` | Admin |
| GET PATCH DELETE | `/api/admin/{places,events,stories,alerts,categories}/:id` | Admin |
| GET | `/api/admin/areas` | Admin |
| GET PATCH | `/api/admin/areas/:id` | Admin |
| POST GET DELETE | `/api/admin/images` | Admin |
| GET | `/api/admin/enquiries` | Admin |

## Rate limiting

`POST /api/admin/login` and `POST /api/enquiries` are rate-limited. The counters are kept in the database (`public.rate_limits`, migration 003), so they are shared by every server instance (including serverless functions) and survive restarts. Only the server can read or change them (service role). If the database cannot be reached, each server instance falls back to counting in its own memory and logs an error.

| Endpoint | Limit (per 15 minutes) | Counted per |
| --- | --- | --- |
| `POST /api/enquiries` | 5 | client |
| `POST /api/admin/login` | 10 | client |
| `POST /api/admin/login` | 10 | account (email, stored only as a SHA-256 hash) |

**Who is "a client"?** Headers like `X-Forwarded-For` can be typed in by anyone, so they are only used when a proxy you control wrote them. Set the **`TRUSTED_PROXY`** environment variable to match the hosting:

| `TRUSTED_PROXY` | Use when | Client address taken from |
| --- | --- | --- |
| unset or `none` (default) | Local development; a Node server reachable directly from the internet | Nothing: forwarding headers are ignored and **all visitors share one counter**. Safe but strict; in production a warning is logged |
| `vercel` | Hosted on Vercel (its edge overwrites these headers) | `X-Real-IP`, else the first `X-Forwarded-For` entry |
| `1` to `9` | Behind that many reverse proxies of your own that each **append** to `X-Forwarded-For` (e.g. nginx `$proxy_add_x_forwarded_for`), and the app is not reachable around them | The entry that many places from the right; anything further left was sent by the visitor and is ignored |

Getting it wrong in the trusting direction lets anyone bypass the limits, so if unsure leave it unset. IPv6 clients are counted per /64 network.

**Known trade-off:** the per-account limit means someone who knows the admin email can keep the admin locked out (`429`) by sending wrong passwords. It lasts at most 15 minutes after their last attempt. Supabase Auth also has its own sign-in limit (`auth.rate_limit.sign_in_sign_ups`); because sign-in runs on the server, Supabase counts the server's address for it.

**Password policy:** the hosted project should require at least 12 characters (Dashboard → Authentication → Providers → Email → minimum password length). The local stack still uses `minimum_password_length = 6` in `supabase/config.jsonc`; changing it is optional for local work.

## Manual setup

1. **Start Supabase:** `npx supabase start`. Then copy `.env.example` to `.env.local` and fill it in from `npx supabase status -o env`.
2. **Create the local admin**, once: `npm run admin:create-local -- admin@example.com 'a-strong-password' "Site Admin"`. This only works against the local stack. For the hosted project, follow [`database.md`](database.md).
3. **Start the app:** `npm run dev`.

## Testing

- `npm run test:db`: pgTAP database tests: `001_security` (schema, permissions, storage) and `002_atomic_writes_rate_limits` (migrations 003 and 004).
- `npm run test:api`: API tests. Needs `npm run dev` running and the local stack. The tests clear the login and enquiry rate-limit counters in the local database before tests that need them; they do not fake client IP headers.
  - **No admin yet:** the tests create a temporary admin and remove it afterwards.
  - **Admin exists:** set `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` to that account.
