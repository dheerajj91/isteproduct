# Gen Z Bombay

## About the Project
Gen Z Bombay is a student-led digital platform project focused on exploring and presenting Bombay through a Gen Z perspective.

The project takes inspiration from [Athaai](https://athaai.com/en), particularly its approach to regional storytelling, content discovery and digital presentation.

Its first product is **Mumbai Local**, a city guide to events, places and news, built in Next.js from the HTML prototype in [`reference/`](reference/).

## Objectives
- Build an engaging and accessible website.
- Develop a distinctive digital identity for Gen Z Bombay.
- Explore effective ways to present local stories and content.
- Create a responsive experience for desktop and mobile users.

## Inspiration
- Reference website: [Athaai](https://athaai.com/en)

## Team
A team of four working on research, product design and development.

## Tech Stack
- [Next.js](https://nextjs.org) 16 (App Router, Turbopack, Cache Components)
- React 19 and TypeScript (strict)
- Tailwind CSS v4, CSS Modules and CSS custom properties
- ESLint (`eslint-config-next`)
- Fonts self-hosted through `next/font`: Playfair Display, DM Sans, Rozha One, Kalam

## Project Status
Rebuilding the Mumbai Local prototype in Next.js.
- [x] Step 1: Foundation (design tokens, theme, fonts, layout, header, navigation, footer, route pages)
- [ ] Home page map and content sections
- [ ] Places (filters, submission form)
- [ ] Events and News
- [ ] My Local (saved items, Saturday plan, passport)

---

## Getting Started

Requirements: Node.js 20.9 or newer (developed on Node 24).

```bash
npm install      # install dependencies
npm run dev      # start the dev server at http://localhost:3000
```

| Script          | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Development server with hot reload   |
| `npm run build` | Production build                     |
| `npm run start` | Serve the production build           |
| `npm run lint`  | Run ESLint                           |
| `npx tsc --noEmit` | Type-check the project            |

## Repository Structure

```
src/
├── app/                  # Routes (App Router)
│   ├── layout.tsx        # Root layout: fonts, phase script, header, footer, metadata
│   ├── globals.css       # Imports the style layers + base element styles
│   ├── page.tsx          # Home  (/)
│   ├── explore/          # /explore
│   ├── events/           # /events
│   ├── places/           # /places
│   └── news/             # /news
├── components/
│   ├── layout/           # Header, Nav, Footer, BackToTop, PhaseSync
│   ├── ui/               # Shared building blocks: Button, Container, PageIntro
│   └── icons/            # Hand-drawn doodle icons (Doodle, DoodleSprite)
├── lib/                  # fonts, site config + navigation, time-of-day phase logic
└── styles/               # Design tokens (see below)
public/brand/             # Logo
reference/                # Original HTML prototype: the visual source of truth
```

## Styling Conventions

Styling uses three layers so the design can change in one place:

1. **`src/styles/tokens.css`**: raw brand values (`--c-vermilion`, fonts, texture). Change brand colours here.
2. **`src/styles/theme.css`**: role-based tokens (`--surface`, `--heading`, `--accent`…) and the time-of-day phases. Components use only these names.
3. **`src/styles/tailwind.css`**: exposes the roles to Tailwind (`bg-surface`, `text-heading`, `font-display`, `max-w-page`, `nav:` breakpoint).

Which tool to use:
- **Tailwind**: layout, spacing, responsive behaviour and common UI.
- **CSS Modules** (`Component.module.css` next to the component): artwork, the map, animations and distinctive visual components (e.g. the sticker navigation).
- **CSS variables**: every colour, font and shared value. Avoid hard-coded hex values in components.

### Time-of-day phases
The site shifts palette with the visitor's local time: `dawn` (5–8), `day` (8–16), `golden` (16–19) and `night`. An inline script in the root layout sets `<html data-phase>` before the first paint. To test a phase, run this in the browser console:

```js
document.documentElement.dataset.phase = "night";
```

---

*This is an ongoing project. Features, architecture and implementation details will be documented as the project evolves.*
