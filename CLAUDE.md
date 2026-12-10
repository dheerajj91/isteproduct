# Gen Z Bombay / Mumbai Local — project rules for Claude

@AGENTS.md

## About the user
- The user is a beginner and the frontend developer on a team of 4.
- Explain everything in simple words, say what each change does, and work in small steps.

## Stack
- Next.js (App Router), TypeScript and Tailwind CSS. Always use these.
- This Next.js version is newer than usual: check `node_modules/next/dist/docs/` before using an API.

## Source of truth
- The FINAL design file is `design-reference/Mumbai_Local_homepage_v29.html`. It is the source of truth
  for colours, fonts, spacing and layout, and it replaces v16 (`Mumbai_Local_homepage_v16.html` is kept
  only for comparison; don't build from it).
- The PRD (`design-reference/GenZ_Bombay_Mumbai_Local_PRD.pdf`) is used only for content and features.
- When a new design version (v30, v31 …) is added: compare it with the previous version and tell the
  user what changed BEFORE editing anything.

## Building rules
- Mobile-first. Everything must work on phone and laptop.
- On the integration branch (`integration/v29-backend`) frontend, backend, CMS and database files may be
  edited. Database changes are additive migrations only (never drop tables/columns/records), are shown to
  the user for approval before they are applied, and are applied only to the LOCAL database.
  Never reset the database, never touch `.env.local`, never apply migrations to hosted/production databases.
- Content comes from Supabase and is always read through ONE data-access layer, `src/lib/data.ts`
  (`getEvents()`, `getPlaces()`, `getNews()`, `getNeighbourhoods()` …). Pages/components never query the
  database or import content files directly. Fixed design data lives in `src/content/`.
- Fictional demo content is only for the LOCAL database (`npm run demo:load`); never publish it anywhere else.
- Rebuild the design as proper Next.js/React components. Never copy-paste raw HTML from the design.

## Make design changes easy
- All colours, fonts and spacing live in one place (Tailwind theme in `src/app/globals.css`).
  Never hard-code hex colours or font names inside pages/components.
- Use reusable components (Navbar, Footer, Card, Button, SectionHeading …) instead of repeating code.
- Keep text content (headings, taglines, link names) in one easy-to-edit content file where practical.

## Git
- Work on the branch `frontend-setup`.
- Push the `frontend-setup` branch to GitHub only when the user asks. Commit only when asked.
- Never push directly to `main`. Changes reach `main` only through pull requests on GitHub.
- Ask before any big change.
