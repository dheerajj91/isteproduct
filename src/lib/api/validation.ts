import "server-only";

// Small hand-written validators. They mirror the CHECK constraints in
// supabase/migrations/001_initial_schema.sql, so bad input gets a helpful
// message here instead of a database error.

export type FieldErrors = Record<string, string>;

/** Trims a string; returns undefined for anything that is not a string. */
export const str = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_RE = /^\+?[0-9][0-9 ()-]{5,18}[0-9]$/;

/** Where an enquiry is in the editors' review (005_v29_content_fields.sql). */
export const ENQUIRY_STATUSES = ["new", "in_review", "closed"] as const;

export const ENQUIRY_TYPES = ["place", "event", "news", "other"] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

/** What the enquiry form may send. The area is a slug here; the route looks up its id. */
export type EnquiryInput = {
  name: string;
  email: string;
  phone: string | null;
  enquiry_type: EnquiryType;
  subject: string | null;
  message: string | null;
  links: string[];
  area_slug: string | null; // null = not given, or "somewhere else in Mumbai"
  event_date: string | null; // "2026-12-20"
  event_time: string | null; // "18:30"
};

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const LINK_RE = /^https?:\/\/\S+$/i;

/**
 * POST /api/enquiries. Only name and email are required, so a plain contact
 * enquiry still works. The rest describes a suggestion (a place, event or
 * story for the editors to look at). Suggestions never create content: an
 * editor reads them in the CMS and decides. Mirrors the CHECK constraints in
 * 001_initial_schema.sql and 005_v29_content_fields.sql.
 */
export function validateEnquiry(body: Record<string, unknown>): { value?: EnquiryInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = str(body.name);
  const email = str(body.email)?.toLowerCase();
  const phone = str(body.phone) || null;
  const type = body.type === undefined ? "other" : body.type;
  const subject = str(body.subject) || null;
  const message = str(body.message) || null;
  const area = str(body.area) || null;
  const eventDate = str(body.event_date) || null;
  const eventTime = str(body.event_time) || null;

  if (!name) errors.name = "Name is required.";
  else if (name.length > 120) errors.name = "Name must be at most 120 characters.";

  if (!email) errors.email = "Email is required.";
  else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";

  if (body.phone !== undefined && body.phone !== null && typeof body.phone !== "string") {
    errors.phone = "Enter a valid phone number: digits, spaces, (), - and an optional leading +.";
  } else if (phone && !PHONE_RE.test(phone)) {
    errors.phone = "Enter a valid phone number: digits, spaces, (), - and an optional leading +.";
  }

  if (!ENQUIRY_TYPES.includes(type as EnquiryType)) errors.type = `Type must be one of: ${ENQUIRY_TYPES.join(", ")}.`;

  if (body.subject !== undefined && typeof body.subject !== "string") errors.subject = "Subject must be text.";
  else if (subject && subject.length > 160) errors.subject = "Subject must be at most 160 characters.";

  if (body.message !== undefined && typeof body.message !== "string") errors.message = "Message must be text.";
  else if (message && message.length > 2000) errors.message = "Message must be at most 2000 characters.";

  let links: string[] = [];
  if (body.links !== undefined) {
    if (!Array.isArray(body.links) || body.links.some((l) => typeof l !== "string")) {
      errors.links = "Links must be a list of web addresses.";
    } else {
      links = (body.links as string[]).map((l) => l.trim()).filter(Boolean);
      if (links.length > 3) errors.links = "Add at most 3 links.";
      else if (links.some((l) => l.length > 2048 || !LINK_RE.test(l))) errors.links = "Links must start with http:// or https://.";
    }
  }

  // "elsewhere" = somewhere else in Mumbai: no area.
  if (body.area !== undefined && typeof body.area !== "string") errors.area = "Area must be a neighbourhood slug.";
  else if (area && area !== "elsewhere" && !SLUG_RE.test(area)) errors.area = "Unknown neighbourhood.";

  if (eventDate && (!DATE_RE.test(eventDate) || Number.isNaN(Date.parse(eventDate)))) {
    errors.event_date = "Event date must look like 2026-12-31.";
  }
  if (eventTime && !TIME_RE.test(eventTime)) errors.event_time = "Start time must look like 18:30.";

  if (Object.keys(errors).length > 0) return { errors };
  return {
    value: {
      name: name!,
      email: email!,
      phone,
      enquiry_type: type as EnquiryType,
      subject,
      message,
      links,
      area_slug: area === "elsewhere" ? null : area,
      // Event details only make sense for an event suggestion.
      event_date: type === "event" ? eventDate : null,
      event_time: type === "event" ? eventTime : null,
    },
    errors,
  };
}
