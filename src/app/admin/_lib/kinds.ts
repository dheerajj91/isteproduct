// What the CMS knows about each kind of content: labels, form fields and
// how a row is summarised in lists. Field names and limits match the API
// (docs/api.md), which matches the database.

import { formatDateTime } from "./format";

export type Status = "draft" | "published" | "archived";
export const STATUSES: Status[] = ["draft", "published", "archived"];
export const STATUS_LABEL: Record<Status, string> = { draft: "Draft", published: "Published", archived: "Archived" };

export type AreaRef = { id: string; name: string; slug: string } | null;
export type CategoryRef = { id: string; name: string; slug: string };

/** A content record as returned by the admin API. */
export type Row = Record<string, unknown> & {
  id: string;
  status: Status;
  updated_at: string;
  created_at: string;
  area?: AreaRef;
  categories?: CategoryRef[];
};

export type Field =
  | { name: string; label: string; type: "title"; max: number }
  | { name: string; label: string; type: "slug" }
  | { name: string; label: string; type: "text"; max: number; required?: boolean; placeholder?: string; help?: string }
  | { name: string; label: string; type: "textarea"; max: number; rows: number; required?: boolean; help?: string }
  | { name: string; label: string; type: "markdown"; max: number }
  | { name: string; label: string; type: "url"; placeholder?: string; help?: string }
  | { name: string; label: string; type: "datetime"; required?: boolean; help?: string }
  | { name: string; label: string; type: "area"; required?: boolean; emptyLabel?: string; help?: string }
  | { name: string; label: string; type: "venue" }
  // A News topic (stories, alerts). Topics are managed under Categories.
  | { name: string; label: string; type: "topic"; help?: string }
  // emptyLabel adds a first choice that saves null (e.g. "Not known").
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; emptyLabel?: string; help?: string }
  // Yes / No / Not known: saves true, false or null. Not known never becomes No.
  | { name: string; label: string; type: "yesno"; help?: string }
  | { name: string; label: string; type: "categories"; categoryType: "place" | "event" }
  | { name: string; label: string; type: "image"; folder: "places" | "events" | "stories" | "areas" };

export type KindKey = "places" | "events" | "stories" | "alerts";

export type Kind = {
  key: KindKey;
  label: string;
  singular: string;
  /** Field holding the display name. */
  titleField: "name" | "title";
  /** Image column, if any. */
  imageField?: "image_path" | "cover_image_path";
  imageUrlField?: "image_url" | "cover_image_url";
  description: string;
  main: Field[];
  side: Field[];
  /** Short facts shown under the title in lists. */
  summary: (row: Row) => (string | null | undefined)[];
  /** Where the item's page lives on the public website (stories are under /news). None = no page. */
  publicPath?: "/places" | "/events" | "/news";
};

const areaName = (row: Row) => row.area?.name;
const categoryNames = (row: Row) => row.categories?.map((c) => c.name).join(", ");

export const KINDS: Record<KindKey, Kind> = {
  places: {
    key: "places",
    publicPath: "/places",
    label: "Places",
    singular: "Place",
    titleField: "name",
    imageField: "image_path",
    imageUrlField: "image_url",
    description: "Cafés, venues and spots across the eight areas.",
    main: [
      { name: "name", label: "Name", type: "title", max: 160 },
      { name: "slug", label: "URL slug", type: "slug" },
      { name: "address", label: "Address", type: "text", max: 300, placeholder: "e.g. 14 Hill Road, Bandra West" },
      {
        name: "google_maps_url",
        label: "Google Maps link",
        type: "url",
        placeholder: "https://maps.app.goo.gl/…",
        help: "In Google Maps: find the place, tap Share, copy the link. Used for the “Get directions” button. No link = no button.",
      },
      {
        name: "description",
        label: "Short description",
        type: "textarea",
        max: 5000,
        rows: 3,
        help: "One or two sentences, shown on cards and in search.",
      },
      {
        name: "body",
        label: "Full description",
        type: "textarea",
        max: 10_000,
        rows: 8,
        help: "Optional. Shown on the place page. Empty = the short description is used.",
      },
      // Optional details used by the website's filters. Leave "Not known" when unsure.
      {
        name: "price_range",
        label: "Price range",
        type: "select",
        emptyLabel: "Not known",
        options: [
          { value: "Free", label: "Free" },
          { value: "Under ₹200", label: "Under ₹200" },
          { value: "₹200-500", label: "₹200-500" },
          { value: "₹500+", label: "₹500+" },
        ],
      },
      {
        name: "noise_level",
        label: "Noise level",
        type: "select",
        emptyLabel: "Not known",
        options: [
          { value: "quiet", label: "Quiet" },
          { value: "buzzy", label: "Buzzy" },
          { value: "loud", label: "Loud" },
        ],
      },
      {
        name: "open_late_note",
        label: "Open late",
        type: "text",
        max: 200,
        placeholder: "e.g. till 1am, station within 5 min walk",
        help: "Fill in only if it is open late. Leave empty if it isn't, or if you don't know.",
      },
      { name: "wifi", label: "Wi-Fi", type: "yesno" },
      { name: "plugs", label: "Charging plugs", type: "yesno" },
      { name: "pet_friendly", label: "Pet-friendly", type: "yesno" },
      { name: "step_free", label: "Step-free access", type: "yesno", help: "Can a wheelchair user get in without steps?" },
    ],
    side: [
      { name: "area_id", label: "Area", type: "area", required: true },
      { name: "category_ids", label: "Categories", type: "categories", categoryType: "place" },
      { name: "image_path", label: "Image", type: "image", folder: "places" },
    ],
    summary: (row) => [areaName(row), categoryNames(row), row.address as string | null],
  },
  events: {
    key: "events",
    publicPath: "/events",
    label: "Events",
    singular: "Event",
    titleField: "title",
    imageField: "image_path",
    imageUrlField: "image_url",
    description: "Gigs, walks, pop-ups and everything with a date.",
    main: [
      { name: "title", label: "Title", type: "title", max: 160 },
      { name: "slug", label: "URL slug", type: "slug" },
      {
        name: "description",
        label: "Short description",
        type: "textarea",
        max: 5000,
        rows: 3,
        help: "One or two sentences, shown on cards and in search.",
      },
      {
        name: "body",
        label: "Full description",
        type: "textarea",
        max: 10_000,
        rows: 8,
        help: "Optional. Shown on the event page. Empty = the short description is used.",
      },
      {
        name: "venue_name",
        label: "Venue name",
        type: "text",
        max: 160,
        placeholder: "e.g. NCPA Experimental Theatre",
        help: "Shown on the event card. If empty, the linked venue (right) is used.",
      },
      { name: "address", label: "Venue address", type: "text", max: 300, placeholder: "e.g. NCPA Marg, Nariman Point" },
      {
        name: "google_maps_url",
        label: "Google Maps link",
        type: "url",
        placeholder: "https://maps.app.goo.gl/…",
        help: "In Google Maps: find the place, tap Share, copy the link. Used for the “Get directions” button. If empty, the linked venue's link is used.",
      },
      { name: "ticket_url", label: "Ticket link", type: "url", placeholder: "https://…" },
    ],
    side: [
      { name: "start_time", label: "Starts (IST)", type: "datetime", required: true },
      { name: "end_time", label: "Ends (IST)", type: "datetime", help: "Optional. Must be after the start." },
      { name: "area_id", label: "Area", type: "area", emptyLabel: "No specific area" },
      { name: "venue_id", label: "Venue", type: "venue" },
      { name: "category_ids", label: "Categories", type: "categories", categoryType: "event" },
      { name: "image_path", label: "Image", type: "image", folder: "events" },
    ],
    summary: (row) => [formatDateTime(row.start_time as string), areaName(row), categoryNames(row)],
  },
  stories: {
    key: "stories",
    publicPath: "/news",
    label: "Stories",
    singular: "Story",
    titleField: "title",
    imageField: "cover_image_path",
    imageUrlField: "cover_image_url",
    description: "Long-form features, guides and city news.",
    main: [
      { name: "title", label: "Headline", type: "title", max: 200 },
      { name: "slug", label: "URL slug", type: "slug" },
      {
        name: "excerpt",
        label: "Excerpt",
        type: "textarea",
        max: 500,
        rows: 3,
        help: "One or two sentences shown on cards and in search.",
      },
      { name: "content", label: "Story", type: "markdown", max: 100_000 },
    ],
    side: [
      { name: "area_id", label: "Area", type: "area", emptyLabel: "Not about one area" },
      { name: "topic_id", label: "Topic", type: "topic", help: "The News page filter this story appears under." },
      { name: "cover_image_path", label: "Cover image", type: "image", folder: "stories" },
    ],
    summary: (row) => [
      areaName(row),
      row.published_at ? `Published ${formatDateTime(row.published_at as string)}` : "Never published",
    ],
  },
  alerts: {
    key: "alerts",
    label: "Alerts",
    singular: "Alert",
    titleField: "title",
    description: "Short notices: train delays, weather, closures.",
    main: [
      { name: "title", label: "Title", type: "title", max: 160 },
      { name: "message", label: "Message", type: "textarea", max: 1000, rows: 4, required: true },
    ],
    side: [
      {
        name: "severity",
        label: "Severity",
        type: "select",
        options: [
          { value: "info", label: "Info" },
          { value: "warning", label: "Warning" },
          { value: "critical", label: "Critical" },
        ],
      },
      { name: "area_id", label: "Area", type: "area", emptyLabel: "City-wide" },
      { name: "topic_id", label: "Topic", type: "topic", help: "The News page filter this alert appears under." },
      {
        name: "expires_at",
        label: "Expires (IST)",
        type: "datetime",
        help: "Hidden from the website after this time. Leave empty to keep it up.",
      },
    ],
    summary: (row) => [
      (row.area?.name as string | undefined) ?? "City-wide",
      row.expires_at
        ? `${new Date(row.expires_at as string) < new Date() ? "Expired" : "Expires"} ${formatDateTime(row.expires_at as string)}`
        : "No expiry",
    ],
  },
};

export const titleOf = (kind: Kind, row: Row) => (row[kind.titleField] as string) || "Untitled";
