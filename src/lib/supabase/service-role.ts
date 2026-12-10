import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { getSupabaseUrl } from "./env";

/**
 * SERVICE ROLE client: bypasses Row Level Security.
 *
 * Used for exactly two things: inserting a validated visitor enquiry
 * (POST /api/enquiries; the database only lets service_role insert
 * enquiries), and the shared rate-limit counters (src/lib/api/rate-limit.ts,
 * table public.rate_limits). Do NOT use it for admin features: those must
 * run as the signed-in admin so RLS keeps protecting the data.
 *
 * The "server-only" import makes the build fail if this file is ever
 * imported into browser code.
 */
export function createServiceRoleClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (server-only env var, see .env.example).");
  }
  return createClient<Database>(getSupabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
