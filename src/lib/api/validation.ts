import "server-only";

// Small hand-written validators. They mirror the CHECK constraints in
// supabase/migrations/001_initial_schema.sql, so bad input gets a helpful
// message here instead of a database error.

export type FieldErrors = Record<string, string>;

/** Trims a string; returns undefined for anything that is not a string. */
export const str = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_RE = /^\+?[0-9][0-9 ()-]{5,18}[0-9]$/;

export type EnquiryInput = { name: string; email: string; phone: string };

export function validateEnquiry(body: Record<string, unknown>): { value?: EnquiryInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = str(body.name);
  const email = str(body.email)?.toLowerCase();
  const phone = str(body.phone);

  if (!name) errors.name = "Name is required.";
  else if (name.length > 120) errors.name = "Name must be at most 120 characters.";

  if (!email) errors.email = "Email is required.";
  else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";

  if (!phone) errors.phone = "Phone number is required.";
  else if (!PHONE_RE.test(phone)) {
    errors.phone = "Enter a valid phone number: digits, spaces, (), - and an optional leading +.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name: name!, email: email!, phone: phone! }, errors };
}
