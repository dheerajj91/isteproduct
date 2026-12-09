// Public Supabase settings. Safe to use in browser and server code: the anon
// key only grants what Row Level Security allows.
//
// process.env.NEXT_PUBLIC_* must be written out in full (not looked up by a
// variable name) so Next.js can inline the values into browser bundles.

export function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
  }
  return url;
}

export function getSupabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Copy .env.example to .env.local and fill it in.",
    );
  }
  return key;
}

/** The storage bucket that holds every site image (created by the migration). */
export const MEDIA_BUCKET = "media";
