"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";

/**
 * Browser client (anon key only). Optional: the frontend can do everything
 * through the /api routes. Use this only if a Client Component needs to talk
 * to Supabase directly, as an anonymous visitor. It CANNOT see the admin
 * session: those cookies are HttpOnly (src/lib/supabase/cookie-options.ts),
 * so admin work must go through the /api/admin routes.
 * Row Level Security decides what it can read or write.
 */
export function createBrowserSupabaseClient() {
  return createBrowserClient<Database>(getSupabaseUrl(), getSupabaseAnonKey());
}
