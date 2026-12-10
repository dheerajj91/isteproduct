import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { ParamError } from "./http";
import { mediaUrl } from "./images";

// Column lists for the public API. Every name here exists in
// supabase/migrations/001_initial_schema.sql. Internal columns
// (stories.author_id, profiles, enquiries) are deliberately not selected.

export const AREA_COLUMNS = "id, name, slug, description, image_path, display_order";

const AREA_REF = "area:areas(id, name, slug)";
// News topic of a story or alert (005_v29_content_fields.sql).
const TOPIC_REF = "topic:topics(id, name, slug)";

// Optional details of a place (002_place_attributes.sql). null = not known.
const PLACE_ATTRIBUTE_COLUMNS =
  "price_range, noise_level, open_late_note, wifi, plugs, pet_friendly, step_free";

export const PLACE_COLUMNS =
  `id, name, slug, description, body, address, google_maps_url, ${PLACE_ATTRIBUTE_COLUMNS}, image_path, created_at, updated_at, ${AREA_REF}, place_categories(category:categories(id, name, slug))` as const;

export const EVENT_COLUMNS =
  `id, title, slug, description, body, start_time, end_time, ticket_url, venue_name, address, google_maps_url, image_path, created_at, updated_at, ${AREA_REF}, venue:places(id, name, slug, address, google_maps_url), event_categories(category:categories(id, name, slug))` as const;

export const STORY_LIST_COLUMNS =
  `id, title, slug, excerpt, cover_image_path, published_at, updated_at, ${AREA_REF}, ${TOPIC_REF}` as const;

export const STORY_COLUMNS =
  `id, title, slug, excerpt, content, cover_image_path, published_at, updated_at, ${AREA_REF}, ${TOPIC_REF}` as const;

export const ALERT_COLUMNS =
  `id, title, message, severity, expires_at, created_at, updated_at, ${AREA_REF}, ${TOPIC_REF}` as const;

// ---------------------------------------------------------------------------
// Mappers: turn database rows into the JSON the frontend receives.
// image_path (a storage path) becomes image_url (a full public URL).
// ---------------------------------------------------------------------------

type AreaRef = { id: string; name: string; slug: string } | null;
type CategoryRef = { id: string; name: string; slug: string };
type CategoryLink = { category: CategoryRef | null };

const categoriesOf = (links: CategoryLink[] | null | undefined) =>
  (links ?? []).map((l) => l.category).filter((c): c is CategoryRef => c !== null);

export function toPublicArea<T extends { image_path: string | null }>(row: T) {
  const { image_path, ...rest } = row;
  return { ...rest, image_url: mediaUrl(image_path) };
}

// "cat_filter" only exists when a list was filtered by category; it is dropped.
export function toPublicPlace<
  T extends { image_path: string | null; area: AreaRef; place_categories: CategoryLink[]; cat_filter?: unknown },
>(row: T) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { image_path, place_categories, cat_filter, ...rest } = row;
  return { ...rest, image_url: mediaUrl(image_path), categories: categoriesOf(place_categories) };
}

export function toPublicEvent<
  T extends { image_path: string | null; area: AreaRef; event_categories: CategoryLink[]; cat_filter?: unknown },
>(row: T) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { image_path, event_categories, cat_filter, ...rest } = row;
  return { ...rest, image_url: mediaUrl(image_path), categories: categoriesOf(event_categories) };
}

export function toPublicStory<T extends { cover_image_path: string | null }>(row: T) {
  const { cover_image_path, ...rest } = row;
  return { ...rest, cover_image_url: mediaUrl(cover_image_path) };
}

// ---------------------------------------------------------------------------
// Lookups used by filters (?area=bandra, ?category=cafes)
// ---------------------------------------------------------------------------

type Client = SupabaseClient<Database>;

/** Returns the area id for a slug, or a 400 error if the area does not exist. */
export async function areaIdFromSlug(supabase: Client, slug: string, param = "area"): Promise<string> {
  const { data, error } = await supabase.from("areas").select("id").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data) throw new ParamError(param, `Unknown area "${slug}". See GET /api/areas for valid slugs.`);
  return data.id;
}

/** Returns the id of a category of the given type, or a 400 error. */
export async function categoryIdFromSlug(
  supabase: Client,
  slug: string,
  type: Database["public"]["Enums"]["category_type"],
): Promise<string> {
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", slug)
    .eq("category_type", type)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new ParamError(
      "category",
      `Unknown ${type} category "${slug}". See GET /api/categories?type=${type} for valid slugs.`,
    );
  }
  return data.id;
}

// List queries add a small helper embed, "cat_filter", used only for
// ?category= filtering. The mappers remove it from the response.
export const PLACE_LIST_COLUMNS = `${PLACE_COLUMNS}, cat_filter:place_categories(category_id)` as const;
export const EVENT_LIST_COLUMNS = `${EVENT_COLUMNS}, cat_filter:event_categories(category_id)` as const;
