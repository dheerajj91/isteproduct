import "server-only";

import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { CACHE_TAGS, type CacheTag, revalidateContent } from "@/lib/cache-tags";
import { isGoogleMapsUrl } from "@/lib/directions";

import { requireAdmin } from "./admin-auth";
import {
  dbError,
  type DbError,
  fail,
  handle,
  isUuid,
  likePattern,
  notFound,
  ok,
  pageMeta,
  ParamError,
  readJsonBody,
  readPagination,
  readSearchParam,
  readSlugParam,
  serverError,
} from "./http";
import { deleteImageIfUnused } from "./image-cleanup";
import { isValidMediaPath, mediaUrl } from "./images";
import { areaIdFromSlug } from "./public-content";
import type { FieldErrors } from "./validation";

// =============================================================================
// Admin create / read / update / delete for one kind of content.
//
// Each content type (places, events, ...) is described ONCE below as a
// `Resource`: its table, its editable fields and their rules (copied from the
// CHECK constraints in the migration). The handlers at the bottom do the
// rest. To add a field: add the column in a migration, then add it here.
//
// All queries use the ADMIN'S OWN SESSION (never the service role), so Row
// Level Security still decides what is allowed.
// =============================================================================

type FieldRule =
  | { type: "text"; required?: boolean; nullable?: boolean; min?: number; max?: number }
  | { type: "slug" }
  | { type: "uuid"; required?: boolean; nullable?: boolean }
  | { type: "timestamp"; required?: boolean; nullable?: boolean }
  | { type: "http_url"; nullable?: boolean }
  // A Google Maps link for "Get directions" (same rule as the public site, src/lib/directions.ts).
  | { type: "maps_url"; nullable?: boolean }
  | { type: "int" }
  | { type: "enum"; values: readonly string[]; required?: boolean; nullable?: boolean }
  // true / false, or null when the answer is not known (never turned into false).
  | { type: "boolean"; nullable?: boolean }
  | { type: "image_path" };

const STATUS = { type: "enum", values: ["draft", "published", "archived"] } as const;

// Same values as the place_price_range and place_noise_level types in the database.
export const PRICE_RANGES = ["Free", "Under ₹200", "₹200-500", "₹500+"] as const;
export const NOISE_LEVELS = ["quiet", "buzzy", "loud"] as const;

export type Resource = {
  /** Singular label used in messages, e.g. "Place". */
  label: string;
  table: "places" | "events" | "stories" | "alerts" | "categories" | "areas" | "topics";
  /** Columns returned by the admin API (all statuses are visible to the admin). */
  select: string;
  fields: Record<string, FieldRule>;
  /** If the slug is left out on create, build it from this field. */
  slugFrom?: "name" | "title";
  /** Columns that hold a path in the media bucket. */
  imageColumns: string[];
  /** Tagging through a junction table (places, events). */
  tagging?: {
    junction: "place_categories" | "event_categories";
    foreignKey: "place_id" | "event_id";
    categoryType: "place" | "event";
  };
  searchColumns: string[];
  order: { column: string; ascending: boolean };
  hasStatus: boolean;
  hasArea: boolean;
  canCreate: boolean;
  canDelete: boolean;
  /** Public-site caches to refresh after a change (src/lib/data.ts), so edits show up straight away. */
  cacheTags: CacheTag[];
};

const AREA_REF = "area:areas(id, name, slug)";
const TOPIC_REF = "topic:topics(id, name, slug)";

export const RESOURCES = {
  places: {
    label: "Place",
    table: "places",
    select: `*, ${AREA_REF}, place_categories(category:categories(id, name, slug))`,
    fields: {
      area_id: { type: "uuid", required: true },
      name: { type: "text", required: true, min: 1, max: 160 },
      slug: { type: "slug" },
      description: { type: "text", nullable: true, max: 5000 }, // one-line summary on cards
      body: { type: "text", nullable: true, max: 10_000 }, // long text on the place page (005)
      address: { type: "text", nullable: true, max: 300 }, // street address, for people to read
      google_maps_url: { type: "maps_url", nullable: true }, // "Get directions" link (005)
      // Optional details (002_place_attributes.sql). null = not known.
      price_range: { type: "enum", values: PRICE_RANGES, nullable: true },
      noise_level: { type: "enum", values: NOISE_LEVELS, nullable: true },
      open_late_note: { type: "text", nullable: true, min: 1, max: 200 },
      wifi: { type: "boolean", nullable: true },
      plugs: { type: "boolean", nullable: true },
      pet_friendly: { type: "boolean", nullable: true },
      step_free: { type: "boolean", nullable: true },
      image_path: { type: "image_path" },
      status: STATUS,
    },
    slugFrom: "name",
    imageColumns: ["image_path"],
    tagging: { junction: "place_categories", foreignKey: "place_id", categoryType: "place" },
    searchColumns: ["name", "description", "address"],
    order: { column: "updated_at", ascending: false },
    hasStatus: true,
    hasArea: true,
    canCreate: true,
    canDelete: true,
    // Events can show their linked place, so they refresh too.
    cacheTags: [CACHE_TAGS.places, CACHE_TAGS.events],
  },
  events: {
    label: "Event",
    table: "events",
    select: `*, ${AREA_REF}, venue:places(id, name, slug, status), event_categories(category:categories(id, name, slug))`,
    fields: {
      area_id: { type: "uuid", nullable: true },
      venue_id: { type: "uuid", nullable: true }, // optional link to a saved place
      // Free-text venue, address and map link (005). Shown instead of the linked place's when set.
      venue_name: { type: "text", nullable: true, min: 1, max: 160 },
      address: { type: "text", nullable: true, max: 300 },
      google_maps_url: { type: "maps_url", nullable: true },
      title: { type: "text", required: true, min: 1, max: 160 },
      slug: { type: "slug" },
      description: { type: "text", nullable: true, max: 5000 },
      body: { type: "text", nullable: true, max: 10_000 },
      start_time: { type: "timestamp", required: true },
      end_time: { type: "timestamp", nullable: true },
      ticket_url: { type: "http_url", nullable: true },
      image_path: { type: "image_path" },
      status: STATUS,
    },
    slugFrom: "title",
    imageColumns: ["image_path"],
    tagging: { junction: "event_categories", foreignKey: "event_id", categoryType: "event" },
    searchColumns: ["title", "description", "venue_name"],
    order: { column: "start_time", ascending: false },
    hasStatus: true,
    hasArea: true,
    canCreate: true,
    canDelete: true,
    cacheTags: [CACHE_TAGS.events],
  },
  stories: {
    label: "Story",
    table: "stories",
    // author_id is filled in by the database (auth.uid()); not editable here.
    select: `*, ${AREA_REF}, ${TOPIC_REF}`,
    fields: {
      area_id: { type: "uuid", nullable: true },
      topic_id: { type: "uuid", nullable: true }, // News filter chip (005)
      title: { type: "text", required: true, min: 1, max: 200 },
      slug: { type: "slug" },
      excerpt: { type: "text", nullable: true, max: 500 },
      content: { type: "text", max: 100_000 }, // Markdown
      cover_image_path: { type: "image_path" },
      status: STATUS,
    },
    slugFrom: "title",
    imageColumns: ["cover_image_path"],
    searchColumns: ["title", "excerpt"],
    order: { column: "updated_at", ascending: false },
    hasStatus: true,
    hasArea: true,
    canCreate: true,
    canDelete: true,
    cacheTags: [CACHE_TAGS.stories],
  },
  alerts: {
    label: "Alert",
    table: "alerts",
    select: `*, ${AREA_REF}, ${TOPIC_REF}`,
    fields: {
      area_id: { type: "uuid", nullable: true }, // null = city-wide
      topic_id: { type: "uuid", nullable: true }, // News filter chip (005)
      title: { type: "text", required: true, min: 1, max: 160 },
      message: { type: "text", required: true, min: 1, max: 1000 },
      severity: { type: "enum", values: ["info", "warning", "critical"] },
      expires_at: { type: "timestamp", nullable: true },
      status: STATUS,
    },
    imageColumns: [],
    searchColumns: ["title", "message"],
    order: { column: "updated_at", ascending: false },
    hasStatus: true,
    hasArea: true,
    canCreate: true,
    canDelete: true,
    cacheTags: [CACHE_TAGS.alerts],
  },
  categories: {
    label: "Category",
    table: "categories",
    select: "*",
    fields: {
      name: { type: "text", required: true, min: 1, max: 60 },
      slug: { type: "slug" },
      category_type: { type: "enum", values: ["place", "event"], required: true },
    },
    slugFrom: "name",
    imageColumns: [],
    searchColumns: ["name"],
    order: { column: "name", ascending: true },
    hasStatus: false,
    hasArea: false,
    canCreate: true,
    canDelete: true,
    cacheTags: [CACHE_TAGS.categories],
  },
  // Topics of stories and alerts (005). Not the same as place/event categories.
  topics: {
    label: "Topic",
    table: "topics",
    select: "*",
    fields: {
      name: { type: "text", required: true, min: 1, max: 60 },
      slug: { type: "slug" },
      display_order: { type: "int" },
    },
    slugFrom: "name",
    imageColumns: [],
    searchColumns: ["name"],
    order: { column: "display_order", ascending: true },
    hasStatus: false,
    hasArea: false,
    canCreate: true,
    canDelete: true, // the database refuses while a story or alert still uses it (409)
    cacheTags: [CACHE_TAGS.topics],
  },
  // The eight areas are fixed (seeded), so they can be edited but not
  // created or deleted through the API. Their slugs never change.
  areas: {
    label: "Area",
    table: "areas",
    select: "*",
    fields: {
      name: { type: "text", required: true, min: 1, max: 80 },
      description: { type: "text", nullable: true, max: 2000 },
      image_path: { type: "image_path" },
      display_order: { type: "int" },
    },
    imageColumns: ["image_path"],
    searchColumns: ["name"],
    order: { column: "display_order", ascending: true },
    hasStatus: false,
    hasArea: false,
    canCreate: false,
    canDelete: false,
    cacheTags: [CACHE_TAGS.areas],
  },
} satisfies Record<string, Resource>;

// -----------------------------------------------------------------------------
// Validation
// -----------------------------------------------------------------------------

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;

/** Checks one value against its rule. Returns [cleanValue] or an error message. */
function checkField(name: string, rule: FieldRule, raw: unknown): [unknown] | string {
  const nullable = "nullable" in rule && rule.nullable;
  const isEmpty = raw === null || (typeof raw === "string" && raw.trim() === "");

  if (isEmpty) {
    if (rule.type === "image_path" || nullable) return [null];
    if (rule.type === "text" && !rule.required && rule.min === undefined) return [""];
    return `${name} is required.`;
  }

  switch (rule.type) {
    case "text": {
      if (typeof raw !== "string") return `${name} must be text.`;
      const v = raw.trim();
      if (rule.min !== undefined && v.length < rule.min) return `${name} is too short.`;
      if (rule.max !== undefined && v.length > rule.max) return `${name} must be at most ${rule.max} characters.`;
      return [v];
    }
    case "slug":
      return typeof raw === "string" && SLUG_RE.test(raw) && raw.length <= 200
        ? [raw]
        : `${name} must use lowercase letters, numbers and single hyphens, e.g. "chai-point".`;
    case "uuid":
      return typeof raw === "string" && UUID_RE.test(raw) ? [raw.toLowerCase()] : `${name} must be a valid id.`;
    case "timestamp":
      return typeof raw === "string" && ISO_RE.test(raw) && !Number.isNaN(Date.parse(raw))
        ? [new Date(raw).toISOString()]
        : `${name} must be a date-time with a time zone, e.g. 2026-12-31T19:30:00+05:30.`;
    case "http_url": {
      if (typeof raw !== "string" || raw.length > 2000) return `${name} must be a link.`;
      try {
        const url = new URL(raw.trim());
        if (url.protocol === "http:" || url.protocol === "https:") return [url.toString()];
      } catch {
        // fall through
      }
      return `${name} must start with http:// or https://.`;
    }
    case "maps_url":
      return typeof raw === "string" && raw.length <= 2048 && isGoogleMapsUrl(raw.trim())
        ? [raw.trim()]
        : `${name} must be copied from Google Maps (Share → Copy link), e.g. https://maps.app.goo.gl/… or https://www.google.com/maps/….`;
    case "int":
      return typeof raw === "number" && Number.isInteger(raw) && Math.abs(raw) < 1_000_000
        ? [raw]
        : `${name} must be a whole number.`;
    case "enum":
      return typeof raw === "string" && rule.values.includes(raw)
        ? [raw]
        : `${name} must be one of: ${rule.values.join(", ")}.`;
    case "boolean":
      return typeof raw === "boolean" ? [raw] : `${name} must be true, false or null.`;
    case "image_path":
      return typeof raw === "string" && isValidMediaPath(raw)
        ? [raw]
        : `${name} must be a path returned by POST /api/admin/images.`;
  }
}

type Parsed = { values: Record<string, unknown>; categoryIds?: string[] };

/** Validates a create (all required fields) or update (any subset) body. */
export function parseBody(
  resource: Resource,
  body: Record<string, unknown>,
  mode: "create" | "update",
): { parsed?: Parsed; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const values: Record<string, unknown> = {};
  let categoryIds: string[] | undefined;

  for (const key of Object.keys(body)) {
    if (key === "category_ids" && resource.tagging) continue;
    if (!(key in resource.fields)) errors[key] = "Unknown or read-only field.";
  }

  for (const [name, rule] of Object.entries(resource.fields)) {
    if (!(name in body)) {
      if (mode === "create" && "required" in rule && rule.required) errors[name] = `${name} is required.`;
      continue;
    }
    const result = checkField(name, rule, body[name]);
    if (typeof result === "string") errors[name] = result;
    else values[name] = result[0];
  }

  // Build a slug from the name/title when it is left out on create.
  if (mode === "create" && "slug" in resource.fields && !("slug" in body) && resource.slugFrom) {
    const source = values[resource.slugFrom];
    const slug = typeof source === "string" ? slugify(source) : "";
    if (slug) values.slug = slug;
    else if (!errors[resource.slugFrom]) errors.slug = "slug is required (could not build one from the text).";
  }

  if (resource.tagging && "category_ids" in body) {
    const raw = body.category_ids;
    if (!Array.isArray(raw) || raw.length > 20 || !raw.every((v) => typeof v === "string" && UUID_RE.test(v))) {
      errors.category_ids = "category_ids must be a list of up to 20 category ids.";
    } else {
      categoryIds = [...new Set(raw.map((v: string) => v.toLowerCase()))];
    }
  }

  if (mode === "update" && Object.keys(values).length === 0 && !categoryIds && !Object.keys(errors).length) {
    errors._ = "Send at least one field to change.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { parsed: { values, categoryIds }, errors };
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

// The table name is chosen at runtime, which the generated types cannot
// follow, so this module talks to Supabase through an untyped client. The
// values written are validated above, and the database checks them again.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any, "public", any>;
type Row = Record<string, unknown>;

/** Adds `<column>_url` next to every image path, and flattens categories. */
function present(resource: Resource, row: Row): Row {
  const out: Row = { ...row };
  for (const col of resource.imageColumns) {
    out[col.replace(/_path$/, "_url")] = mediaUrl(row[col] as string | null);
  }
  if (resource.tagging) {
    const links = (row[resource.tagging.junction] ?? []) as { category: unknown }[];
    out.categories = links.map((l) => l.category).filter(Boolean);
    delete out[resource.tagging.junction];
  }
  return out;
}

async function fetchOne(supabase: AnyClient, resource: Resource, id: string) {
  return supabase.from(resource.table).select(resource.select).eq("id", id).maybeSingle<Row>();
}

/** Ensures every id is a category of the right type. Returns an error Response or null. */
async function checkCategories(supabase: AnyClient, resource: Resource, ids: string[]) {
  if (!resource.tagging || ids.length === 0) return null;
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .in("id", ids)
    .eq("category_type", resource.tagging.categoryType);
  if (error) return dbError(error, "checkCategories");
  if ((data ?? []).length !== ids.length) {
    return fail(400, "validation_failed", "Please correct the highlighted fields.", {
      fields: { category_ids: `Every id must be an existing ${resource.tagging.categoryType} category.` },
    });
  }
  return null;
}

/**
 * Creates (id null) or updates a place/event AND replaces its categories in one
 * database transaction (migration 004, admin_save_tagged_item). If anything
 * fails, nothing is saved: no new row without its categories, and no edited
 * row that lost its old categories. Runs as the signed-in admin, so RLS applies.
 * `categoryIds` undefined leaves the categories as they are.
 * Returns the row id, or null if an update found no row.
 */
async function saveTagged(
  supabase: AnyClient,
  resource: Resource,
  id: string | null,
  values: Record<string, unknown>,
  categoryIds: string[] | undefined,
): Promise<{ id: string | null; error: DbError | null }> {
  const { data, error } = await supabase.rpc("admin_save_tagged_item", {
    p_table: resource.table,
    p_id: id,
    p_values: values,
    p_category_ids: categoryIds ?? null,
  });
  return { id: (data as string | null) ?? null, error };
}

async function readIdParam(ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) throw new ParamError("id", "The id in the URL is not valid.");
  return id.toLowerCase();
}

// -----------------------------------------------------------------------------
// Route handler factories
// -----------------------------------------------------------------------------

/** GET (list) and POST (create) for /api/admin/<resource>. */
export function collectionHandlers(resource: Resource) {
  const name = `/api/admin/${resource.table}`;

  const GET = handle(`GET ${name}`, async (request: NextRequest) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
    const supabase = auth.supabase as unknown as AnyClient;

    const params = request.nextUrl.searchParams;
    const page = readPagination(params, 50, 100);
    const q = readSearchParam(params);
    const status = params.get("status");
    const areaSlug = resource.hasArea ? readSlugParam(params, "area") : undefined;
    const type = params.get("type");

    let query = supabase.from(resource.table).select(resource.select, { count: "exact" });

    if (status !== null && resource.hasStatus) {
      if (!STATUS.values.includes(status as (typeof STATUS.values)[number])) {
        throw new ParamError("status", '"status" must be draft, published or archived.');
      }
      query = query.eq("status", status);
    }
    if (type !== null && resource.table === "categories") {
      if (type !== "place" && type !== "event") throw new ParamError("type", '"type" must be place or event.');
      query = query.eq("category_type", type);
    }
    if (areaSlug) query = query.eq("area_id", await areaIdFromSlug(auth.supabase, areaSlug));
    if (q) {
      const p = likePattern(q);
      query = query.or(resource.searchColumns.map((c) => `${c}.ilike.${p}`).join(","));
    }

    const { data, error, count } = await query
      .order(resource.order.column, { ascending: resource.order.ascending })
      .order("id", { ascending: true })
      .range(page.from, page.to);

    if (error) return dbError(error, `GET ${name}`);
    return ok(
      (data as unknown as Row[]).map((row) => present(resource, row)),
      { meta: pageMeta(page, count) },
    );
  });

  const POST = handle(`POST ${name}`, async (request: NextRequest) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
    const supabase = auth.supabase as unknown as AnyClient;
    if (!resource.canCreate) return fail(405, "invalid_request", `${resource.label}s cannot be created.`);

    const body = await readJsonBody(request, 256 * 1024);
    if (body instanceof Response) return body;

    const { parsed, errors } = parseBody(resource, body, "create");
    if (!parsed) return fail(400, "validation_failed", "Please correct the highlighted fields.", { fields: errors });

    if (parsed.categoryIds) {
      const bad = await checkCategories(supabase, resource, parsed.categoryIds);
      if (bad) return bad;
    }

    let createdId: string;
    if (resource.tagging) {
      // Row and categories are saved together, or not at all.
      const saved = await saveTagged(supabase, resource, null, parsed.values, parsed.categoryIds);
      if (saved.error) return dbError(saved.error, `POST ${name}`);
      if (!saved.id) return serverError(`POST ${name}`, "admin_save_tagged_item returned no id");
      createdId = saved.id;
    } else {
      const { data: created, error } = await supabase
        .from(resource.table)
        .insert(parsed.values)
        .select("id")
        .single<{ id: string }>();
      if (error) return dbError(error, `POST ${name}`);
      createdId = created.id;
    }

    revalidateContent(...resource.cacheTags);

    const { data: row, error: readError } = await fetchOne(supabase, resource, createdId);
    if (readError || !row) return dbError(readError ?? {}, `POST ${name} (read back)`);
    return ok(present(resource, row), { status: 201 });
  });

  return { GET, POST };
}

/** GET, PATCH (edit, publish, archive...) and DELETE for /api/admin/<resource>/:id. */
export function itemHandlers(resource: Resource) {
  const name = `/api/admin/${resource.table}/[id]`;
  type Ctx = { params: Promise<{ id: string }> };

  const GET = handle(`GET ${name}`, async (request: NextRequest, ctx: Ctx) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
    const id = await readIdParam(ctx);

    const { data, error } = await fetchOne(auth.supabase as unknown as AnyClient, resource, id);
    if (error) return dbError(error, `GET ${name}`);
    if (!data) return notFound(resource.label);
    return ok(present(resource, data));
  });

  const PATCH = handle(`PATCH ${name}`, async (request: NextRequest, ctx: Ctx) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
    const supabase = auth.supabase as unknown as AnyClient;
    const id = await readIdParam(ctx);

    const body = await readJsonBody(request, 256 * 1024);
    if (body instanceof Response) return body;

    const { parsed, errors } = parseBody(resource, body, "update");
    if (!parsed) return fail(400, "validation_failed", "Please correct the highlighted fields.", { fields: errors });

    // Remember the current image paths, to clean up replaced images afterwards.
    const { data: before, error: beforeError } = await fetchOne(supabase, resource, id);
    if (beforeError) return dbError(beforeError, `PATCH ${name}`);
    if (!before) return notFound(resource.label);

    if (parsed.categoryIds) {
      const bad = await checkCategories(supabase, resource, parsed.categoryIds);
      if (bad) return bad;
    }

    if (resource.tagging) {
      // Row and categories change together, or not at all.
      const saved = await saveTagged(supabase, resource, id, parsed.values, parsed.categoryIds);
      if (saved.error) return dbError(saved.error, `PATCH ${name}`);
      if (!saved.id) return notFound(resource.label); // RLS hid it, or it was just deleted
    } else if (Object.keys(parsed.values).length > 0) {
      const { data: updated, error } = await supabase
        .from(resource.table)
        .update(parsed.values)
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) return dbError(error, `PATCH ${name}`);
      if (!updated) return notFound(resource.label); // RLS hid it, or it was just deleted
    }

    revalidateContent(...resource.cacheTags);

    for (const col of resource.imageColumns) {
      const oldPath = before[col] as string | null;
      if (col in parsed.values && oldPath && oldPath !== parsed.values[col]) {
        await deleteImageIfUnused(auth.supabase, oldPath);
      }
    }

    const { data: row, error: readError } = await fetchOne(supabase, resource, id);
    if (readError || !row) return dbError(readError ?? {}, `PATCH ${name} (read back)`);
    return ok(present(resource, row));
  });

  const DELETE = handle(`DELETE ${name}`, async (request: NextRequest, ctx: Ctx) => {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
    const supabase = auth.supabase as unknown as AnyClient;
    if (!resource.canDelete) return fail(405, "invalid_request", `${resource.label}s cannot be deleted.`);
    const id = await readIdParam(ctx);

    const { data: deleted, error } = await supabase
      .from(resource.table)
      .delete()
      .eq("id", id)
      .select(resource.imageColumns.length ? `id, ${resource.imageColumns.join(", ")}` : "id")
      .maybeSingle<Row>();
    if (error) return dbError(error, `DELETE ${name}`);
    if (!deleted) return notFound(resource.label);
    revalidateContent(...resource.cacheTags);

    for (const col of resource.imageColumns) {
      const path = deleted[col] as string | null;
      if (path) await deleteImageIfUnused(auth.supabase, path);
    }
    return ok({ id, deleted: true });
  });

  return { GET, PATCH, DELETE };
}
