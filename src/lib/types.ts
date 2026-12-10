/*
  The SHAPES of our content, based on PRD section 8.1.
  When the real database arrives, it must return data in these shapes,
  so the pages and components never need to change.
*/

/** Content that editors manage moves through these states (PRD 5.3). */
export type Status = "draft" | "published" | "archived";

/** The three main kinds of listing on the site. */
export type ContentType = "news" | "event" | "place";

/** A neighbourhood ("Area" in the PRD). */
export type Neighbourhood = {
  id: string;
  name: string; // "Fort / Kala Ghoda"
  shortName: string; // label on the map pin: "Kala Ghoda"
  slug: string; // used in web addresses: "fort-kala-ghoda"
  nameMarathi: string; // "फोर्ट / काला घोडा"
  region: string; // "South Mumbai"
  description: string;
  coordinates: { lat: number; lng: number }; // real-world position
  // Position on the hand-drawn homepage map (a 600 x 640 drawing).
  // labelSide: which side of the dot the name label sits on.
  mapPosition: { x: number; y: number; labelSide: "left" | "right" };
};

/** A category. Categories can be nested using parentId (PRD 5.1). */
export type Category = {
  id: string;
  name: string; // "Study spaces"
  slug: string; // "study-spaces"
  parentId: string | null; // null = top-level category
  contentType: ContentType;
  // Optional display texts (only some categories need them):
  shortName?: string; // shorter name for badges/chips, e.g. "Pet-friendly"
  tagline?: string; // line under a Places badge, e.g. "chai, not tea"
  cardLabel?: string; // label on a card, e.g. "Cafe" (shown as "CAFE · Colaba")
};

/** Fields every listing shares (PRD "Content"). */
type ContentBase = {
  id: string;
  title: string;
  slug: string;
  description: string; // one-line summary
  body: string; // the full text
  areaSlug: string; // which Neighbourhood
  categorySlug: string; // which Category
  image: string | null; // null = no photo yet, we show a drawing
  status: Status;
  publishedAt: string; // ISO date, e.g. "2026-12-05"
};

export type NewsItem = ContentBase & {
  type: "news";
  readMinutes: number;
};

export type EventItem = ContentBase & {
  type: "event";
  eventDate: string; // "2026-12-12"
  time: string; // "18:30" (24-hour)
  venue: string;
  bookingUrl: string | null;
  expiresAt: string; // after this date the event is hidden
  goingCount: number; // how many people said "Going". 0 = no shared count (V1 keeps "Going" in the browser)
  /** Street address of the venue, for people to read. null = not given. */
  address: string | null;
  /** Google Maps link for "Get directions" (https). null = none. See lib/directions.ts. */
  googleMapsUrl: string | null;
};

/** A public holiday or city day, shown on the Calendar page. */
export type Holiday = {
  date: string; // first day, "2026-01-26"
  name: string;
  kind: "holiday" | "city"; // public holiday (★) or city day (✿)
  days: number; // how many days in a row it lasts (usually 1)
  /** "moon": moon-based, may shift by a day. "approx": varies by a few days. null: fixed date. */
  dateNote: "moon" | "approx" | null;
};

export type PriceRange = "Free" | "Under ₹200" | "₹200-500" | "₹500+";

export type Place = ContentBase & {
  type: "place";
  priceRange: PriceRange | null; // null = not known yet
  noise: "quiet" | "buzzy" | "loud" | null; // null = not known yet
  /** Open late? null = no. Otherwise a short, community-reported note,
      e.g. "station within 5 min walk". */
  openLateNote: string | null;
  wifi: boolean;
  plugs: boolean;
  petFriendly: boolean;
  stepFree: boolean; // step-free access
  /** Street address, for people to read. null = not given. */
  address: string | null;
  /** A full Google Maps link (https), for "Get directions". null = none yet.
      Only checked links are shown (see lib/directions.ts). */
  googleMapsUrl: string | null;
};

/** A "Poll of the day" question with two answers. */
export type Poll = {
  id: string;
  question: string; // "Vada pav or sandwich?"
  options: [string, string];
};

/** A city alert / update (PRD "Alerts"). */
export type Alert = {
  id: string;
  title: string;
  message: string;
  areaSlug: string | null; // null = whole city
  validFrom: string; // shown from this date...
  validUntil: string; // ...until this date (then hidden)
  /** What it's about: a news category slug (e.g. "city-disruptions"),
      so the News page chips can filter updates and stories together. */
  topic: string;
};

/* ---------- Submissions (PRD 5.4) ---------- */

/** What someone wants to tell the editors about. */
export type SubmissionType = "event" | "place" | "news" | "other";


/** One "Submit a listing" form, as sent to submitListing(). Never published automatically. */
export type Submission = {
  name: string;
  email: string;
  phone: string; // "" if not given
  type: SubmissionType;
  title: string;
  description: string;
  links: string[]; // 0 to 3 web addresses
  areaSlug: string; // a neighbourhood slug, or "elsewhere"
  eventDate: string | null; // "2026-12-20", only for events
  eventTime: string | null; // "18:30", only for events
};
