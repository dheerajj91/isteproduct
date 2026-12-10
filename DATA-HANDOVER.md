# Data handover: frontend → backend

Hi! This file is for whoever builds the real database / API.

**The short version:** the website never reads data directly. Every page asks a small set of
functions for data. Right now those functions return dummy data from `src/data/dummy.ts`.
Your job is to **rewrite the inside of these functions** so they talk to the real database.
As long as they return data in the **same shape** (same field names, same types), no page or
component needs to change.

- Reading content: `src/lib/data.ts` (runs on the server)
- Things visitors *do* (submit, save, vote, "Going"): `src/lib/browser-data.ts` (runs in the browser)
- Search entry point from the browser: `src/lib/search-action.ts`
- All the data shapes (types): `src/lib/types.ts` ← **the contract. Keep it in sync.**

---

## How to read the field tables

- **Type** uses TypeScript names: `string` = text, `number` = number, `boolean` = true/false,
  `string[]` = a list of texts, `"a" | "b"` = must be exactly one of those values.
- **Required?**
  - **Yes**: the field must always be there and must have a real value.
  - **Yes, can be null**: the field must always be there, but its value may be `null`
    (meaning "nothing"). Please send `null`, not leave the field out.
  - **Optional**: the field may be left out completely.
- **Dates** are text in ISO format: `"2026-12-12"`. **Times** are 24-hour text: `"18:30"`.
- **Slugs** are lowercase, web-address-friendly names, e.g. `"fort-kala-ghoda"`. Pages link to
  each other by slug, so slugs must be **unique** and **must not change** once published.

---

## Shared rules for the content lists

These apply to `getNews`, `getEvents`, `getPlaces` and their single-item versions:

1. **Only `status: "published"` items are ever returned.** Drafts and archived items must never
   reach the website.
2. `areaSlug` must match the `slug` of a real neighbourhood (see `getNeighbourhoods`).
3. `categorySlug` must match the `slug` of a real category (see `getCategories`).
4. Optional filters `{ area?: string; category?: string }`:
   - `area` = a neighbourhood slug → only items in that neighbourhood.
   - `category` = a category slug → only items with exactly that `categorySlug`.
   - No filter → everything (published).

---

# Part 1: Reading content (`src/lib/data.ts`)

## `getNeighbourhoods()`

**What it does:** returns all neighbourhoods (the 8 areas on the map).
**Returns:** `Promise<Neighbourhood[]>`, a list in the order they should be shown.

**Used by:** every page (the site layout uses it for the "My Local" panel), Home (`/`),
Events (`/events`), Calendar (`/calendar`, area names in the day panel), Places (`/places`),
News (`/news`), Neighbourhood page (`/neighbourhoods/[slug]`, to know which pages to build),
Submit (`/submit`, the area dropdown).

### `Neighbourhood` fields

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `id` | `string` | Yes | Unique id |
| `name` | `string` | Yes | Full name, `"Fort / Kala Ghoda"` |
| `shortName` | `string` | Yes | Short label on the map pin, `"Kala Ghoda"` |
| `slug` | `string` | Yes | `"fort-kala-ghoda"`, used in web addresses |
| `nameMarathi` | `string` | Yes | `"फोर्ट / काला घोडा"` |
| `region` | `string` | Yes | `"South Mumbai"` |
| `description` | `string` | Yes | A few sentences about the area |
| `coordinates` | `{ lat: number; lng: number }` | Yes | Real-world position (for distances) |
| `mapPosition` | `{ x: number; y: number; labelSide: "left" \| "right" }` | Yes | Position on the hand-drawn homepage map (a 600 × 640 drawing) and which side the label sits on. This is a **design** value, so ask the frontend dev before changing it. |

## `getNeighbourhood(slug)`

**What it does:** returns **one** neighbourhood by its slug.
**Input:** `slug: string`
**Returns:** `Promise<Neighbourhood | null>`. `null` if no neighbourhood has that slug (the page then shows "not found").

**Used by:** Neighbourhood page (`/neighbourhoods/[slug]`), and the detail pages
`/events/[slug]`, `/places/[slug]`, `/news/[slug]` (to show the area name).

---

## `getCategories(contentType?, { childrenOf? })`

**What it does:** returns categories, **in the order they should be shown** (the order of
badges and filter chips on the pages). Categories can be nested: a category points to its
parent with `parentId`.

**Inputs (all optional):**
- `contentType`: `"news" | "event" | "place"`: only categories for that kind of content.
- `options.childrenOf`: a category **slug**: only the *direct children* of that category.

Examples:
- `getCategories()` → all categories
- `getCategories("place")` → every place category (parents and children)
- `getCategories("place", { childrenOf: "places" })` → only the direct children of "Places"
  (Cafes, Restaurants, Study spaces …). Returns `[]` if the parent doesn't exist.

**Returns:** `Promise<Category[]>`

**Used by:** Home (`/`), Events (`/events`), Calendar (`/calendar`, the event-type filter chips,
from `getCategories("event", { childrenOf: "events" })`), Places (`/places`), News (`/news`),
Neighbourhood page, and all three detail pages (`/events/[slug]`, `/places/[slug]`, `/news/[slug]`).

**Important:** the frontend expects three **top-level** categories with these exact slugs:
`"places"`, `"events"`, `"news"`. The filter chips/badges are their children.

### `Category` fields

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `id` | `string` | Yes | Unique id, e.g. `"places/cafes"` |
| `name` | `string` | Yes | `"Study spaces"` |
| `slug` | `string` | Yes | `"study-spaces"` |
| `parentId` | `string` | Yes, can be null | The **id** (not slug) of the parent. `null` = top-level |
| `contentType` | `"news" \| "event" \| "place"` | Yes | Which kind of content it is for |
| `shortName` | `string` | Optional | Shorter name for badges, e.g. `"Pet-friendly"` |
| `tagline` | `string` | Optional | Fun line under a Places badge, e.g. `"chai, not tea"` |
| `cardLabel` | `string` | Optional | Label on a card, e.g. `"Cafe"` (shown as "CAFE · Colaba") |

---

## Fields shared by News, Events and Places

News items, events and places all have these fields **plus** their own extra fields (below).

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `id` | `string` | Yes | Unique id |
| `title` | `string` | Yes | Headline / name |
| `slug` | `string` | Yes | Used in the web address, e.g. `/events/<slug>` |
| `description` | `string` | Yes | One-line summary (shown on cards, used by search) |
| `body` | `string` | Yes | The full text (shown on the detail page) |
| `areaSlug` | `string` | Yes | Slug of the neighbourhood |
| `categorySlug` | `string` | Yes | Slug of the category |
| `image` | `string` | Yes, can be null | Image web address. `null` = no photo yet (we show a drawing) |
| `status` | `"draft" \| "published" \| "archived"` | Yes | Only `"published"` is ever returned |
| `publishedAt` | `string` (date) | Yes | `"2026-12-05"` |
| `type` | `"news"` / `"event"` / `"place"` | Yes | Fixed value per kind (see below) |

---

## `getNews({ area?, category? })`

**What it does:** returns published news stories, **newest first** (by `publishedAt`).
**Returns:** `Promise<NewsItem[]>`

**Used by:** Home (`/`), News (`/news`), Neighbourhood page (with `{ area }`), and
`/news/[slug]` (to know which story pages to build).

### `NewsItem` fields = shared fields **plus**:

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `type` | `"news"` | Yes | Always `"news"` |
| `readMinutes` | `number` | Yes | Reading time, e.g. `4` |

## `getNewsItem(slug)`

**What it does:** returns **one** published story by slug.
**Returns:** `Promise<NewsItem | null>`, `null` if not found or not published.
**Used by:** News story page (`/news/[slug]`).

---

## `getEvents({ area?, category? })`

**What it does:** returns published events, **soonest first** (sorted by `eventDate`, then `time`).
**Returns:** `Promise<EventItem[]>`

Note: hiding events whose `expiresAt` date has passed happens **in the browser** (because pages
are built ahead of time and "today" is only known when someone visits). So please return
expired-but-published events too; the frontend hides them.

**Used by:** Home (`/`), Events (`/events`), Calendar (`/calendar`), Neighbourhood page
(with `{ area }`), and `/events/[slug]` (to know which event pages to build).

### `EventItem` fields = shared fields **plus**:

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `type` | `"event"` | Yes | Always `"event"` |
| `eventDate` | `string` (date) | Yes | `"2026-12-12"` |
| `time` | `string` (time) | Yes | `"18:30"` (24-hour) |
| `venue` | `string` | Yes | Where it happens (name of the venue) |
| `bookingUrl` | `string` | Yes, can be null | Ticket/booking link. `null` = no booking needed |
| `expiresAt` | `string` (date) | Yes | After this date the event is hidden |
| `goingCount` | `number` | Yes | How many people tapped "Going" |

### What the Calendar page (`/calendar`, design v29) needs from each event

The Calendar puts every event on its day, shows its start time, and gives it a colour by type.
So for the Calendar, each event **must** have:

- **A start date and time:** `eventDate` (`"2026-12-12"`) and `time` (`"18:30"`, 24-hour).
  Both are already required. They are **Mumbai time**, with no time zone added. The Calendar
  uses the time to sort a day's events, to find the "Next event" (the next one that hasn't
  started yet), and to group busy days (more than 4 events) into Morning (before 12:00),
  Afternoon (12:00–15:59), Evening (16:00–20:59) and Late night (21:00 and later).
- **An event type:** `categorySlug`, the slug of an **event category**: a child of the
  top-level `"events"` category (see `getCategories`). It sets the event's colour dot and filter
  chip. Today the event types are `concerts`, `hackathons`, `college-events`, `workshops`,
  `exhibitions`, `stand-up`, `performances` and `community-meetups`, and each has its own
  colour. An event whose type has no colour is shown in dark red.
  The v29 design file uses four example types (Concert, Workshop, Hackathon and Festival).
  The first three are our `concerts`, `workshops` and `hackathons`. **There is no Festival
  category yet.** If you add one, tell the frontend dev so it gets its own colour.

Events can last only one day on the Calendar (there is no end date or end time yet).

## `getEvent(slug)`

**What it does:** returns **one** published event by slug.
**Returns:** `Promise<EventItem | null>`, `null` if not found.
**Used by:** Event page (`/events/[slug]`).

---

## `getHolidays({ kind? })`

**What it does:** returns public holidays and "city days" (big days in Mumbai, like the Kala
Ghoda Arts Festival or Ganpati Visarjan), **earliest first** (by `date`).
**Input (optional):** `kind`: `"holiday"` or `"city"` → only that kind. Leave it out to get both.
**Returns:** `Promise<Holiday[]>`

Please return past ones too: the page works out what's coming up in the browser (like events).
Today the list comes from the v29 design file and covers 2026 to early 2027, so **someone needs
to add each new year's dates**.

**Used by:** Calendar (`/calendar`) only. It uses them for the ★ / ✿ labels on the days, the
"Next holiday" note, the day panel, and long weekends. A long weekend is 3 or more days off in a
row, where a day off is a Saturday, a Sunday or a `"holiday"`. City days don't count.

### `Holiday` fields

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `date` | `string` (date) | Yes | The (first) day, `"2026-01-26"` |
| `name` | `string` | Yes | `"Republic Day"`, `"Kala Ghoda Arts Festival"` |
| `kind` | `"holiday" \| "city"` | Yes | `"holiday"` = public holiday (★, counts as a day off); `"city"` = city day (✿) |
| `days` | `number` | Yes | How many days in a row it lasts, at least `1` (e.g. Kala Ghoda Arts Festival = `9`) |
| `dateNote` | `"moon" \| "approx"` | Yes, can be null | `"moon"` = moon-based date, may shift by a day (Eid, Muharram …); `"approx"` = varies by a few days (monsoon onset); `null` = fixed date |

If two holidays fall on the same day (e.g. Independence Day and Parsi New Year), send them as
**two separate items**.

---

## `getPlaces({ area?, category? })`

**What it does:** returns published places (cafes, study spots …). No special sort order.
**Returns:** `Promise<Place[]>`

**Used by:** every page (the site layout uses it for the "My Local" saved-places panel),
Home (`/`), Places (`/places`), Neighbourhood page (with `{ area }`), and `/places/[slug]`
(to know which place pages to build).

### `Place` fields = shared fields **plus**:

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `type` | `"place"` | Yes | Always `"place"` |
| `priceRange` | `"Free" \| "Under ₹200" \| "₹200-500" \| "₹500+"` | Yes | Exactly one of these texts |
| `noise` | `"quiet" \| "buzzy" \| "loud"` | Yes | How loud it is |
| `openLateNote` | `string` | Yes, can be null | `null` = not open late. Otherwise a short note, e.g. `"station within 5 min walk"` |
| `wifi` | `boolean` | Yes | Has Wi-Fi |
| `plugs` | `boolean` | Yes | Has charging plugs |
| `petFriendly` | `boolean` | Yes | Pets allowed |
| `stepFree` | `boolean` | Yes | Step-free (wheelchair) access |
| `address` | `string` | Yes, can be null (filling it in is optional) | A **full Google Maps link** (https) to the place, e.g. `"https://www.google.com/maps/search/?api=1&query=Irani+Bun+Maska+Club+Colaba+Mumbai"`. `null` = no link yet. See the note below. |

### The `address` field: a link, not a street address

Despite its name, `address` holds a **Google Maps link**, not a street address like
"Shop 4, Colaba Causeway". It is used by the **"Get directions ↗"** button on the place page
(`/places/[slug]`), which opens the link in a new tab. Place cards don't use it.

The frontend only shows the button when the link passes a safety check
(`getDirectionsUrl()` in `src/lib/directions.ts`). The link must:

1. be a complete web address,
2. start with `https://`, and
3. point to Google Maps, on one of these:
   - `google.com/maps` or `www.google.com/maps`
   - `google.co.in/maps` or `www.google.co.in/maps`
   - `maps.google.com`
   - `maps.app.goo.gl` (the short links the Maps app's "Share" button makes)
   - `goo.gl/maps`

Anything else is **hidden**, not shown as a broken button. That includes empty text, a street
address, `http://` links, other websites and `javascript:` links. The easiest format to
generate is Google's official search link:
`https://www.google.com/maps/search/?api=1&query=PLACE+NAME+AREA+MUMBAI`
(spaces become `+`, and other special characters are URL-encoded, e.g. `&` → `%26`).

Please still **check links on the server** before saving them, because the browser check only
decides whether to show the button.

## `getPlace(slug)`

**What it does:** returns **one** published place by slug.
**Returns:** `Promise<Place | null>`, `null` if not found.
**Used by:** Place page (`/places/[slug]`).

---

## `searchContent(query, type?)`

**What it does:** finds published news / events / places whose **title or description contains
ALL the typed words** (any order, upper/lower case doesn't matter).
`searchContent("chai bandra")` matches items containing both "chai" and "bandra".

**Inputs:**
- `query: string`: what the visitor typed (max 100 characters; extra is cut off before it gets here).
- `type?: "news" | "event" | "place"`: only search one kind. Leave out = search all.

**Returns:** `Promise<{ type: "news" | "event" | "place"; id: string }[]>`, only the **type
and id** of each match (the page already has the full items). Empty query → `[]`.

| Field | Type | Required? |
|---|---|---|
| `type` | `"news" \| "event" \| "place"` | Yes |
| `id` | `string` | Yes |

**Used by:** the search boxes on Events (`/events`), Places (`/places`) and News (`/news`).
The browser doesn't call it directly. It calls `findMatchingIds(query, type)` in
`src/lib/search-action.ts`, a server function that checks the inputs and then calls
`searchContent`. You can swap in a real database search (e.g. full-text search) inside
`searchContent` and nothing else changes.

---

## `getPolls()`

**What it does:** returns all "Poll of the day" questions. The homepage shows one per day
(they take turns: day number ÷ number of polls).
**Returns:** `Promise<Poll[]>`
**Used by:** Home (`/`), the "Poll of the day" section.

### `Poll` fields

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `id` | `string` | Yes | Unique id |
| `question` | `string` | Yes | `"Vada pav or sandwich?"` |
| `options` | `[string, string]` | Yes | Exactly **two** answers |
| `baseCounts` | `[number, number]` | Yes | Vote counts for the two answers. Today these are sample numbers; with a database these become the real counts. |

---

## `getAlerts({ area?, topic? })`

**What it does:** returns city alerts / local updates (e.g. train disruptions), **newest first**
(by `validFrom`).
**Inputs (optional):** `area` = neighbourhood slug; `topic` = a **news category slug**.
**Returns:** `Promise<Alert[]>`

Note: like events, hiding alerts outside their `validFrom`–`validUntil` dates happens in the
browser. Please return them all; the frontend hides old ones.

**Used by:** Home (`/`, the alert bar at the top) and News (`/news`, the "Local updates" column).

### `Alert` fields

| Field | Type | Required? | Meaning / example |
|---|---|---|---|
| `id` | `string` | Yes | Unique id |
| `title` | `string` | Yes | Short headline |
| `message` | `string` | Yes | The alert text |
| `areaSlug` | `string` | Yes, can be null | Neighbourhood slug. `null` = whole city |
| `validFrom` | `string` (date) | Yes | Shown from this date … |
| `validUntil` | `string` (date) | Yes | … until this date |
| `topic` | `string` | Yes | A **news category slug** (e.g. `"city-disruptions"`), so the News page chips can filter alerts and stories together |

---

# Part 2: Things visitors do (`src/lib/browser-data.ts`)

These run **in the visitor's browser**. Today they save into the browser's own storage
(`localStorage`), so nothing reaches a server. When the backend exists, the inside of these
should send a request to your API.

## `submitListing(data)`: most important one

**What it does:** sends the "Submit a listing" form to the editors.
**Input:** `data: Submission` (below).
**Returns:** `Promise<{ ok: true; id: string } | { ok: false }>`
- Success → `{ ok: true, id: "<new submission id>" }`
- Any failure → `{ ok: false }` (the form then shows an error and lets the person try again)

**Today:** keeps the last 20 submissions in the browser and always says it worked.
**Later (you):** send it to the server, e.g. `POST /api/submissions`.

**Used by:** Submit page (`/submit`), in the `SubmitForm` component.

### `Submission` fields

| Field | Type | Required? | Rules the form already checks |
|---|---|---|---|
| `name` | `string` | Yes | 2–60 characters |
| `email` | `string` | Yes | Looks like an email (`a@b.cc`) |
| `phone` | `string` | Yes, can be empty `""` | If given: digits, spaces, `-`, optional leading `+`; 7–15 digits |
| `type` | `"event" \| "place" \| "news" \| "other"` | Yes | One of these |
| `title` | `string` | Yes | 3–80 characters |
| `description` | `string` | Yes | 20–1000 characters |
| `links` | `string[]` | Yes, can be empty `[]` | 0–3 links, each starting with `http://` or `https://` |
| `areaSlug` | `string` | Yes | A neighbourhood slug, **or** the special value `"elsewhere"` ("Somewhere else in Mumbai") |
| `eventDate` | `string` (date) | Yes, can be null | **Required when `type` is `"event"`** (not in the past); otherwise `null` |
| `eventTime` | `string` (time) | Yes, can be null | **Required when `type` is `"event"`**; otherwise `null` |
| `images` | `SubmissionImage[]` | Yes, can be empty `[]` | 0–3 images, each JPEG/PNG/WebP, max 5 MB |

`SubmissionImage` = `{ name: string; type: string; size: number }`, only the file's **details**
(file name, file type like `"image/png"`, size in bytes). The actual image files are not
uploaded yet. **You'll need to decide how images get uploaded**, and we'll then change the
form to send the real files (e.g. as `FormData`).

⚠️ **Security note:** the checks above only run in the browser to help people fill in the form.
Anyone can skip them. **The server must check everything again**, limit how often one person
can submit (rate limiting), scan uploaded files, and put submissions in the editors' review
queue. **Nothing is ever published automatically.**

## `submitPollVote(poll, choice)`

**What it does:** records a vote in today's poll (one vote per browser per day) and returns the
new counts.
**Inputs:** `poll: Poll`, `choice: 0 | 1` (first or second answer).
**Returns:** `Promise<[number, number]>`, the vote counts for the two answers.
**Today:** remembers the vote in the browser; counts = `baseCounts` + your vote.
**Later:** `POST` the vote, return the real counts.
**Used by:** Home (`/`), the "Poll of the day" section.

Helpers next to it (browser-only, probably no backend needed):
- `getPollCounts(poll, myChoice)` → `[number, number]`: the counts to display.
- `useMyVote(poll, day)` → `0 | 1 | null`: what this browser voted today.
- `pollForDay(polls, day)` → `Poll`: picks today's question.

## `toggleGoing(eventId)` / `useGoingIds()`

**What it does:** marks / unmarks "I'm going" on an event.
- `toggleGoing(eventId: string)` → `boolean` (`true` = now going)
- `useGoingIds()` → `string[]`: ids of events this browser is going to

**Today:** browser only (the `goingCount` shown comes from the event data and doesn't change).
**Later:** send to the server so `goingCount` becomes real.
**Used by:** event cards and the event page: Events (`/events`), Neighbourhood page,
Event page (`/events/[slug]`).

## Saved places ("My Local"): `toggleSavedPlace(id)`, `useSavedPlaceIds()`, `clearSavedPlaces()`

**What it does:** lets a visitor save places to their own list.
- `toggleSavedPlace(id: string)` → `boolean` (`true` = now saved)
- `useSavedPlaceIds()` → `string[]`: saved place ids, oldest first
- `clearSavedPlaces()` → nothing

**Today:** browser only. Can stay that way until there are user accounts.
**Used by:** the "My Local" panel (every page), save buttons on Home (`/`), Places (`/places`),
Neighbourhood page and Place page (`/places/[slug]`).

## Read local updates: `markUpdatesRead(ids)`, `useReadUpdateIds()`

**What it does:** remembers which local updates (alerts) a visitor has read.
- `markUpdatesRead(ids: string[])` → nothing
- `useReadUpdateIds()` → `string[]`

**Today:** browser only. Probably fine to keep it that way.
**Used by:** News (`/news`), the "Local updates" column ("Mark all read").

---

# Quick summary: which page uses what

| Page | Functions it uses |
|---|---|
| Every page (site layout / My Local panel) | `getPlaces`, `getNeighbourhoods`, saved-places functions |
| Home `/` | `getNeighbourhoods`, `getEvents`, `getPlaces`, `getNews`, `getCategories`, `getAlerts`, `getPolls`, `submitPollVote`, saved-places functions |
| Events `/events` | `getEvents`, `getCategories`, `getNeighbourhoods`, `searchContent` (via `findMatchingIds`), `toggleGoing` |
| Calendar `/calendar` | `getEvents`, `getHolidays`, `getCategories`, `getNeighbourhoods` |
| Event page `/events/[slug]` | `getEvents`, `getEvent`, `getNeighbourhood`, `getCategories`, `toggleGoing` |
| Places `/places` | `getPlaces`, `getNeighbourhoods`, `getCategories`, `searchContent` (via `findMatchingIds`), saved-places functions |
| Place page `/places/[slug]` | `getPlaces`, `getPlace` (incl. `address` for "Get directions"), `getNeighbourhood`, `getCategories`, saved-places functions |
| News `/news` | `getNews`, `getAlerts`, `getCategories`, `getNeighbourhoods`, `searchContent` (via `findMatchingIds`), `markUpdatesRead` |
| News story `/news/[slug]` | `getNews`, `getNewsItem`, `getNeighbourhood`, `getCategories` |
| Neighbourhood `/neighbourhoods/[slug]` | `getNeighbourhoods`, `getNeighbourhood`, `getPlaces`, `getEvents`, `getNews`, `getCategories`, `toggleGoing`, saved-places functions |
| Submit `/submit` | `getNeighbourhoods`, `submitListing` |
| Explore `/explore`, Map `/map` | None yet (placeholder pages) |

---

## Questions? Things to agree on together

1. **Image upload:** how `submitListing` should send the real image files.
2. **"Going" and poll counts:** whether these should be real (stored on the server) for launch.
3. **Field names:** if the database uses different names (e.g. `area_slug`), please convert
   them to the names above **inside** the functions, so pages don't change.
4. If you need to **add or rename a field**, tell the frontend dev first so `src/lib/types.ts`
   gets updated at the same time.
5. **Holidays:** who adds each new year's holidays and city days, and who fixes the moon-based
   dates once they're announced.
6. **Event types:** whether a Festival type is needed (the v29 design shows one). We may also
   need an end date for events that run over several days.
