/*
  CATEGORY DESIGN DATA
  --------------------
  Editors manage categories (places, events) and topics (news stories and
  alerts) in the CMS. The website groups them under three top-level
  headings, and some have extra display texts from the v29 design. Both are
  design choices, so they live here, matched by slug. Anything without an
  entry simply shows its name.

  The ORDER of each list below is the order of the badges/chips on the pages;
  categories that are not listed come after them, sorted by name.
  Read categories through getCategories() in src/lib/data.ts, never directly.
*/
import type { Category, ContentType } from "@/lib/types";

/** The three top-level groups (id = slug). Children point to these with parentId. */
export const categoryGroups: { slug: string; name: string; contentType: ContentType }[] = [
  { slug: "places", name: "Places", contentType: "place" },
  { slug: "events", name: "Events", contentType: "event" },
  { slug: "news", name: "News", contentType: "news" },
];

type Extra = Pick<Category, "shortName" | "tagline" | "cardLabel">;

/** Preferred order and display texts, per content type. */
export const categoryDesign: Record<ContentType, [slug: string, extra: Extra][]> = {
  place: [
    ["cafes", { tagline: "chai, not tea", cardLabel: "Cafe" }],
    ["restaurants", { tagline: "khaana khazana", cardLabel: "Food" }],
    ["study-spaces", { tagline: "padhai chalu", cardLabel: "Study" }],
    ["date-spots", { tagline: "kuch kuch hota hai", cardLabel: "Date spot" }],
    ["gaming-spaces", { tagline: "level up", cardLabel: "Gaming" }],
    ["pet-friendly", { shortName: "Pet-friendly", tagline: "paws and pav", cardLabel: "Pet-friendly" }],
    ["hidden-gems", { tagline: "chhupa rustom", cardLabel: "Hidden gem" }],
  ],
  event: [
    ["concerts", {}],
    ["hackathons", {}],
    ["college-events", {}],
    ["workshops", {}],
    ["exhibitions", {}],
    ["stand-up", {}],
    ["performances", {}],
    ["community-meetups", {}],
  ],
  // News "categories" are the topics of stories and alerts.
  news: [
    ["local-news", {}],
    ["new-openings", {}],
    ["community-stories", {}],
    ["cultural-developments", {}],
    ["city-disruptions", {}],
  ],
};
