/*
  Helpers for generateStaticParams() on the detail pages (/places/[slug] …).

  With Cache Components, Next.js needs at least one page to build ahead of
  time. When the database has nothing published yet (e.g. a fresh install),
  we build one placeholder page instead, and the page shows "not found" for
  it. Pages for content published later are built on their first visit.
  See node_modules/next/dist/docs/messages/empty-generate-static-params.md.
*/

/** A slug that can never be real (real slugs are lowercase letters, digits and hyphens). */
export const PLACEHOLDER_SLUG = "__placeholder__";

export function staticSlugs(items: { slug: string }[]): { slug: string }[] {
  return items.length > 0 ? items.map((i) => ({ slug: i.slug })) : [{ slug: PLACEHOLDER_SLUG }];
}
