# Mumbai Local — Project status

Branch: `integration/v29-backend` (merge commit `8dce1d0`). Recovery point: `backup/pre-claude-integration`.
Nothing below has been committed, pushed or deployed. All database work is on the LOCAL Supabase only.

Status keys: ✅ done and verified · 🟡 implemented, not verified · ⬜ not started · ⛔ blocked (needs a decision or outside access)

Last full check (10 Dec 2026): type-check ✅ · lint ✅ · production build ✅ · DB tests 179/179 ✅ ·
**API tests 73/73 ✅** (against `npm run dev`, as documented, re-run after the CMS fixes; admin login given for the run only, not stored) ·
**browser test in Chrome, phone 390×844 and laptop 1366×768 ✅** (public site + CMS, see "Browser test results") · **CMS audit ✅** (see "CMS audit results").

---

## Phase 1 — Repository audit and integration ✅

| # | Task | Status | Notes |
|---|---|---|---|
| 1.1 | Merge conflicts (`.gitignore`, `AGENTS.md`, `next.config.ts`) | ✅ | Both sides kept. Security headers + `devIndicators: false` both in `next.config.ts`. |
| 1.2 | Remove the backend branch's unused prototype frontend | ✅ | 13 files. Nothing imported them; they caused the only 2 type errors and were a second design system. |
| 1.3 | Type-check, lint, build | ✅ | All pass. |
| 1.4 | DB tests | ✅ | Tests 001 assumed an empty database (no admin, no content). Now they reuse the existing local admin and only look at their own fixtures. Still rolled back; nothing persists. |
| 1.5 | Local Supabase | ✅ | Running. Migrations 001–005 applied. 8 areas, 1 admin (untouched), 15 categories, 5 topics, demo content (see 4.1). |

Removed files: `src/components/layout/{Header,Nav,BackToTop,PhaseSync}.tsx`, `src/components/layout/Nav.module.css`,
`src/components/ui/PageIntro.tsx`, `src/components/icons/Doodle.tsx`, `src/lib/{fonts,phase,site}.ts`,
`src/styles/{tailwind,theme,tokens}.css`.

### Integration discrepancy report (found → resolution)

| Frontend (v29) needed | Database had | Resolution |
|---|---|---|
| Neighbourhood map data (Marathi name, region, map position, coordinates) | name, slug, description, order | Fixed design data in `src/content/neighbourhoods.ts`, joined by slug. DB keeps editable text. |
| Categories with parents, display texts, News categories | flat place/event categories, none seeded | 15 categories seeded (insert-if-missing). Parents = the 3 groups; taglines in `src/content/categories.ts`. News "categories" = **topics** (D2). |
| Place long text + Google Maps link | description, free-text address | Migration 005: `body`, `google_maps_url` (D1). Address is now the real street address. |
| Event venue text, long text | venue had to be a saved place | Migration 005: `venue_name`, `address`, `google_maps_url`, `body` (D3). Linked place still works as a fallback. |
| Story topic, read time | no topic | Migration 005: `topic_id`. Read time calculated from the text. |
| Alert topic | no topic | Migration 005: `topic_id`. |
| Submit form (type, title, description, links, area, date, images) | name, email, phone only | Migration 005: suggestion fields + review status. Images dropped (decision). Visitors only suggest (D4). |
| "Going" counts, poll counts | none | "Going" count hidden (no real count). Poll shows only "You picked X" (D7). |
| Holidays | none | Reference content in `src/content/holidays.ts`. |

Other findings: Admin CMS has its own look (`admin.css`), fine for an internal tool. `reference/…v10.html` kept (seed comment
refers to it). Untracked `backend-package.txt`, `frontend-package.txt` in the repo root are not ours; left alone.

---

## Decisions (from the user)
- **D1** Places get a separate `google_maps_url` (validated). "Get directions" uses it; hidden when missing/invalid. Physical address stays separate.
- **D2** Reusable, CMS-managed **topics** for stories and alerts (normalised table). Topics ≠ categories.
- **D3** Events get a free-text venue. Venue, address and Google Maps URL are separate fields.
- **D4** **No user-submitted listings.** Visitors can only *suggest* → stored as an **enquiry** → editor reviews in CMS → editor alone creates/publishes.
- **D5** Additive migrations only, LOCAL database only, after approval. Migration 005 was approved as written and applied locally.
- **D6** Suggestion form: image upload removed (links instead). Form wording changed to "suggest" (layout unchanged).
- **D7** Poll of the day: after voting, show only "You picked X". No made-up numbers, no result bars, no "sample" label, no shared voting, no migration.
- `CLAUDE.md` updated: backend/DB edits allowed on the integration branch under D5; content comes from Supabase; demo content is local-only.

---

## Phase 2 — Frontend ↔ backend integration

| # | Task | Status | Notes |
|---|---|---|---|
| 2.1 | Migration `005_v29_content_fields.sql` | ✅ | Applied locally (backup of local data taken first). 40 new pgTAP tests (`003_v29_content_fields.test.sql`): RLS, checks, visitor/stranger/admin rights. |
| 2.2 | Data layer `src/lib/data.ts` reads Supabase | ✅ | Same function names and shapes as before. Anonymous client → **only published** content (RLS). Cached per type with tags; refreshed on CMS save and at least hourly. |
| 2.3 | Remove dummy data from the site | ✅ | `src/data/dummy.ts` deleted. "Sample listing" badges and "fictional samples" notes removed. Verified: 0 occurrences on the site. |
| 2.4 | Homepage, places, events, news, neighbourhoods, calendar, map, explore | ✅ | All return 200 with real data; detail pages for places/events/stories work. |
| 2.5 | Empty database | ✅ | Site builds and runs with nothing published (one hidden placeholder page per detail route, shows "not found"). |
| 2.6 | Get Directions | ✅ | Places and events. Only real Google Maps links; checked in the CMS API and again on the page. |
| 2.7 | Event details | ✅ | Venue name, address, directions, long text. Events that ended > 7 days ago are not loaded; the browser hides expired ones (v29 logic). |
| 2.8 | Stories | ✅ | Story text is Markdown, now rendered safely (`src/components/ui/Markdown.tsx`, no HTML). |
| 2.9 | Photos from the CMS | ✅ | Cards and pages show uploaded images (next/image, lazy-loaded, sized); drawn scene when there is none. Only our own Supabase `media` folder is allowed. |
| 2.10 | Suggestion form → enquiries | ✅ | Posts to `/api/enquiries`; server field errors shown next to fields; rate-limit message. Verified: enquiry stored, **no content created**. |
| 2.11 | Search | ✅ | Browser: "irani" 8 → 1 place, nonsense → 0 with an empty-state message. |
| 2.12 | My Local saved places | ✅ | Browser: saving a place shows it in the My Local panel (phone + laptop). Browser storage only (no accounts in V1). |
| 2.13 | Map & area selection | ✅ | Homepage map: tap/click Bandra opens its ticket (places/events/area links); Enter opens a stop with the keyboard; Escape closes. `?area=bandra` filter works. |
| 2.14 | **New items published after a deploy** | ✅ | **Bug found and fixed:** their detail pages gave error 500 (Next.js could not build a page for a new address on the first visit). Fixed with `export const instant = false` on the 4 detail pages (documented Next.js option). Verified: new place → 200, then served from cache. |
| 2.15 | Poll of the day (D7) | ✅ | Browser: vote → "You picked Vada pav", no bars/numbers; remembered after reload. |
| 2.16 | Loading / error states | 🟡 | Empty states verified (search, empty DB). Database-down error page not yet tested. |

## Phase 3 — Admin CMS

| # | Task | Status | Notes |
|---|---|---|---|
| 3.1 | New fields in CMS forms | ✅ | Browser: place form has Google Maps link + Full description; event form has venue name + maps link; story/alert forms have Topic (lists the 5 topics). |
| 3.2 | Topics manager | ✅ | Browser: "News topics" section on Categories. API test: create, use, delete refused while in use (409). |
| 3.3 | Enquiry review | ✅ | Browser: a suggestion sent from the public form appears under New on the dashboard and Enquiries screen; status changed to In review from the dropdown. API test: only status can change. |
| 3.4 | Public site refreshes after CMS save | ✅ | API test: publish → visible on the page at once; unpublish → gone. |
| 3.5 | All CMS screens, phone + laptop | ✅ | Login, Overview, Places/Events/Stories/Alerts lists and "new" forms, Categories, Enquiries, Media: all load, nothing wider than the screen, no console errors. Phone menu opens; sign out works. |
| 3.6 | Admin API tests | ✅ | 73/73 against `npm run dev`. Against a production build the 2 cookie tests fail **by design** (they expect plain-http dev cookies; production correctly adds `Secure`). |
| 3.7 | CMS audit (see "CMS audit results" below) | ✅ | Laptop + phone in Chrome. 5 problems found and fixed; 1 structural issue for a decision (O6). |

## Phase 4 — Data & content

| # | Task | Status | Notes |
|---|---|---|---|
| 4.1 | Demo dataset | ✅ | `scripts/demo-content/demo-content.json` (the fictional v29 samples) + `npm run demo:load` / `demo:remove`. Local database only (refuses others). Drafts by default; `--publish` to show locally. Slugs start with `demo-`. Event dates move to start tomorrow. Currently **published locally** for testing. |

## CMS audit results (Chrome, laptop 1366×768 and phone 390×844)

| Check | Before | Now |
|---|---|---|
| Wrong password | ✅ "That email and password don't match." (doesn't reveal whether the account exists) | ✅ |
| Login rate limit | ✅ blocks after too many attempts (my repeated test sign-ins hit it; it reset by itself) | ✅ |
| Empty required field | ✅ browser stops the save and points at the field | ✅ |
| Error messages | ⚠️ showed database names: "google_maps_url must be a Google Maps link" | ✅ field labels: "Google Maps link must be copied from Google Maps (Share → Copy link) …" |
| Failed save on a long form | ⚠️ error could be off-screen | ✅ focus jumps to the first field with a problem |
| Duplicate slug | ✅ clear message | ✅ |
| Slug field address | ⚠️ stories showed `/stories/…` (real address is `/news/…`) | ✅ real address shown |
| Changing a published item's slug | ⚠️ mild note | ✅ warns that shared links will stop working |
| "View on website" | ⚠️ missing | ✅ link for published places, events and stories |
| **Unsaved changes** | ❌ no warning: leaving the form, closing the tab or signing out lost the text | ✅ asks first (links, sidebar, sign out, tab close/reload); Cancel stays |
| **Session ended while saving** | ❌ jumped to the login page: unsaved text lost | ✅ stays, keeps the text, explains how to sign in again in a new tab, then Save works |
| Wrong image file | ✅ "only JPEG, PNG, WebP or AVIF images are allowed" | ✅ |
| Delete | ✅ in-page confirmation, Escape/Cancel keep it; deleted page shows "not found" | ✅ |
| Publish → website | ✅ visible straight away | ✅ |
| Phone layout | ✅ menu, forms, buttons usable | ✅ |

**Root cause of the unsaved-changes bug:** the CMS is rendered *inside* the public site's layout (header, footer,
My Local panel, taxi animation are hidden with CSS on /admin, but still run). The public taxi animation caught every
link click in the CMS first and navigated itself. Fixed by keeping the taxi out of /admin (see O6 for the proper fix).

## Browser test results (Chrome, phone 390×844 and laptop 1366×768)

Pages: `/`, `/places`, `/events`, `/news`, `/calendar`, `/submit`, `/neighbourhoods/bandra`, a place, an event and a story page, an unknown address, and all CMS screens.

| Check | Result |
|---|---|
| Every page loads (200; unknown address shows "not found") | ✅ both sizes |
| Nothing wider than the screen (no sideways scrolling) | ✅ both sizes |
| No JavaScript errors in the console | ✅ (only expected: 404 on the unknown page, 401 on the CMS login page before signing in) |
| Every image has alt text, every button/link and form field has a name | ✅ |
| One main heading per page, page language set | ✅ |
| First Tab key goes to "Skip to main content" | ✅ |
| Save button is 44×44 px on phone (easy to tap) | ✅ |
| Journeys: poll, search, My Local, area filter, Get directions (opens Google Maps in new tab), events list, News topic chips, homepage map, suggestion form (empty → 5 fields marked, focus on first; valid → thank-you) | ✅ both sizes |
| CMS journeys: login, forms, topics, enquiry review, phone menu, sign out | ✅ both sizes |

Test data created by the browser run (2 suggestions, `@test.invalid`) was deleted afterwards. The test script lives only in the scratchpad (not in the project).

## Outstanding issues (found in testing)
| # | Issue | Suggested fix | Needs |
|---|---|---|---|
| O1 | ~~`/map` and `/explore` "coming soon" placeholders~~ | **Removed** (approved). Both now show "not found" (404, noindex). Real map stays on the homepage. | ✅ done |
| O2 | ~~Footer "Contact" link went to a placeholder address.~~ **Done:** "Contact" now opens the suggestion/enquiry form (`/submit`); no placeholder email is published. | Add a real email later in `src/content/site.ts` if the team wants one. | ✅ done |
| O3 | ~~Mixed page-title styles~~ | Fixed by O1: all pages now use "X · Mumbai Local – मुंबई". | ✅ done |
| O4 | The database-down error page has not been tested in a browser. | Phase 5. | — |
| O6 | ~~The CMS ran inside the public site layout.~~ **Done:** public pages moved into the `src/app/(public)` route group (same web addresses); `/admin` has its own root layout and loads no public components, fonts or data; `src/app/global-not-found.tsx` covers unknown addresses. Moving between the website and the CMS is now a full page load (expected). | Done | — |
| O7 | Venue picker in the event form lists at most 100 places. | Fine for launch; switch to a search box if places grow past ~100. | — |
| O5 | Not yet tested: Safari/iPhone and Firefox (only Chrome was available here), real touch devices, screen readers. | Manual check by the team before launch. | Team |

## Phases 4–10 — remaining: CMS audit (3.7), data quality & CSV import, UX/a11y polish, SEO & security, analytics plan, deployment prep, handover

---

## Known limitations / things to know
- **Direct database changes need a cache refresh.** The site caches database results (refreshed on every CMS save, and at least hourly). Changes made *outside* the CMS (SQL editor, scripts, CSV import) show up within an hour, or after a fresh build. This Next.js version also reuses cached results between builds: a local `next build` after a direct DB change can show old data; delete the `.next` folder first.
- **Unknown pages return status 200** with the "not found" page and a `noindex` tag (documented Next.js behaviour with streaming). Search engines will not index them.
- Search filters the cached published lists in memory: fine for hundreds of items, would need a database search for many thousands.
- Areas added in the CMS that are not in `src/content/neighbourhoods.ts` are not shown on the map (no spot on the drawing).
- Story/alert without a topic: shown under "All" only.
- "Going", saved places, passport and poll votes live in the visitor's browser only (no accounts in V1).

## Blockers / decisions needed
2. ~~O2: contact email~~ done: footer "Contact" opens the enquiry form.
(Admin API tests and the poll decision are done.)

## Change log (this session)
- Resolved merge conflicts; removed unused prototype frontend.
- Fixed DB test 001 so it works with the local admin and existing content.
- Migration 005 + tests 003; regenerated `src/lib/supabase/database.types.ts`; 15 categories added to `supabase/seed.sql` (applied locally, insert-only).
- `src/lib/data.ts` rewritten for Supabase; new `src/lib/cache-tags.ts`, `src/lib/static-params.ts`; content files `src/content/{neighbourhoods,categories,holidays,polls}.ts`.
- Types: places/events gain `googleMapsUrl`, `address` = street address; price/noise may be unknown. `src/lib/directions.ts` uses `googleMapsUrl`.
- Pages: place/event detail (address, directions, long text, photos), story Markdown, photos on all cards, sample text removed, "going" count hidden.
- Suggestion form: posts to the API, no image upload, "suggest" wording.
- API: enquiry validation + route (suggestion fields, optional phone, 16 KB), public API returns new fields, admin resources gain new fields + `topics`, Google-Maps-only check, cache refresh on every admin change, `PATCH /api/admin/enquiries/:id` (status only), enquiry list filter.
- CMS: new form fields, topic picker, News topics manager, enquiry review screen, dashboard "New enquiries".
- Tests: enquiry API tests extended; new `tests/api/v29-fields.test.mjs`; topics added to test cleanup.
- Docs: `docs/api.md` enquiry section. Scripts: `scripts/load-demo-content.mjs`, npm `demo:load`, `demo:remove`.
- `CLAUDE.md` rules updated (approved).
- Poll: "You picked X" only; `baseCounts`, result bars and sample texts removed (`PollSection.tsx`, `polls.ts`, `types.ts`, `browser-data.ts`, `site.ts`).
- Fix: new places/events/stories/areas published after a deploy gave error 500 → `export const instant = false` on the 4 detail pages.
- Test fix: `tests/api/admin.test.mjs` looked for `frame-ancestors none`; the correct (and sent) header is `frame-ancestors 'none'`.
- `/submit` tab title: "Suggest a place".
- CMS audit fixes: unsaved-changes guard (`src/app/admin/_components/CmsLink.tsx`, the Next.js "Blocking navigation" pattern; all CMS links use `CmsLink`; sign out asks too); session-ended save keeps the text (`redirectOnSignOut` option in `_lib/api.ts`); focus first invalid field; field labels in error messages; real public address in the slug field (`publicPath` in `kinds.ts`) + warning for published items; "View on website" link; friendlier Google Maps error text (`admin-content.ts`).
- Taxi animation (`TaxiTransition.tsx`) no longer runs on CMS pages.
- Removed placeholder pages `src/app/map/page.tsx`, `src/app/explore/page.tsx`, `src/components/layout/PlaceholderPage.tsx` and their unused text (`hiddenNavLinks`, `placeholderPages` in `site.ts`). Verified: both addresses 404 + noindex, all other pages 200, clean build.
