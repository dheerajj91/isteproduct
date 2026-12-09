import { submitPage } from "@/content/site";
import { dayOf } from "@/lib/events";
import type { Submission, SubmissionType } from "@/lib/types";

/*
  "SUBMIT A LISTING" RULES (PRD 5.4).
  These checks only help people fill in the form. They are NOT security:
  anyone can skip browser checks, so the backend must check everything
  again, limit how often one person can submit (rate limiting) and scan
  uploaded files.
*/

const e = submitPage.errors;

export const SUBMISSION_TYPES: SubmissionType[] = ["event", "place", "news", "other"];
export const ELSEWHERE = "elsewhere"; // the "Somewhere else in Mumbai" choice

export const LIMITS = {
  name: { min: 2, max: 60 },
  title: { min: 3, max: 80 },
  description: { min: 20, max: 1000 },
  links: 3,
  images: 3,
  imageBytes: 5 * 1024 * 1024, // 5 MB
  imageTypes: ["image/jpeg", "image/png", "image/webp"],
};

/** What the form holds while you type (all text). */
export type FormValues = {
  name: string;
  email: string;
  phone: string;
  type: SubmissionType | "";
  title: string;
  description: string;
  links: string; // one per line
  area: string;
  eventDate: string;
  eventTime: string;
};
export type Field = keyof FormValues | "images";
export type Errors = Partial<Record<Field, string>>;

export const EMPTY_FORM: FormValues = {
  name: "", email: "", phone: "", type: "", title: "", description: "",
  links: "", area: "", eventDate: "", eventTime: "",
};

/** The order fields appear in (the cursor jumps to the first problem). */
export const FIELD_ORDER: Field[] = [
  "name", "email", "phone", "type", "title", "description", "links", "area", "eventDate", "eventTime", "images",
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS = /^\+?[\d\s-]+$/;
const LINK = /^https?:\/\/[^\s.]+\.[^\s]+$/i;

/** The links box split into lines (empty lines ignored). */
export const linesOf = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

/** Check the form. today = day number from the browser (null = don't check "in the past"). */
export function validate(v: FormValues, today: number | null): Errors {
  const errors: Errors = {};
  const name = v.name.trim();
  const title = v.title.trim();
  const description = v.description.trim();
  const phoneDigits = v.phone.replace(/\D/g, "").length;
  const links = linesOf(v.links);

  if (name.length < LIMITS.name.min) errors.name = e.name;
  else if (name.length > LIMITS.name.max) errors.name = e.nameLong;
  if (!EMAIL.test(v.email.trim())) errors.email = e.email;
  if (v.phone.trim() && (!PHONE_CHARS.test(v.phone.trim()) || phoneDigits < 7 || phoneDigits > 15)) errors.phone = e.phone;
  if (!v.type) errors.type = e.type;
  if (title.length < LIMITS.title.min) errors.title = e.title;
  else if (title.length > LIMITS.title.max) errors.title = e.titleLong;
  if (description.length < LIMITS.description.min) errors.description = e.description;
  else if (description.length > LIMITS.description.max) errors.description = e.descriptionLong;
  if (links.length > LIMITS.links) errors.links = e.linksMany;
  else if (links.some((l) => !LINK.test(l))) errors.links = e.links;
  if (!v.area) errors.area = e.area;
  if (v.type === "event") {
    if (!v.eventDate) errors.eventDate = e.eventDate;
    else if (today !== null && dayOf(v.eventDate) < today) errors.eventDate = e.eventDatePast;
    if (!v.eventTime) errors.eventTime = e.eventTime;
  }
  return errors;
}

/** Check newly chosen image files: returns the good ones and a message about the rest. */
export function checkImages(current: File[], chosen: File[]): { files: File[]; error: string | undefined } {
  let error: string | undefined;
  const files = [...current];
  for (const f of chosen) {
    if (!LIMITS.imageTypes.includes(f.type)) error = e.imageType(f.name);
    else if (f.size > LIMITS.imageBytes) error = e.imageSize(f.name);
    else if (files.length >= LIMITS.images) error = e.imagesMany;
    else files.push(f);
  }
  return { files, error };
}

/** Turn the (checked) form into what submitListing() expects. */
export function toSubmission(v: FormValues, images: File[]): Submission {
  const isEvent = v.type === "event";
  return {
    name: v.name.trim(),
    email: v.email.trim(),
    phone: v.phone.trim(),
    type: v.type as SubmissionType,
    title: v.title.trim(),
    description: v.description.trim(),
    links: linesOf(v.links),
    areaSlug: v.area,
    eventDate: isEvent ? v.eventDate : null,
    eventTime: isEvent ? v.eventTime : null,
    images: images.map((f) => ({ name: f.name, type: f.type, size: f.size })),
  };
}
