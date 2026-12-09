// Creates the client admin account in the LOCAL Supabase stack.
//
//   npm run admin:create-local -- <email> <password> "<Display name>"
//
// What it does (same as the manual steps in docs/database.md):
//   1. Creates a confirmed auth user (public sign-up is disabled, so this
//      uses the Auth admin API with the service role key).
//   2. Inserts the single row in public.profiles that makes them the admin.
//
// It refuses to run against anything except a localhost Supabase URL. For the
// hosted project, follow docs/database.md instead.

import { createClient } from "@supabase/supabase-js";

const [email, password, displayName = "Site Admin"] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email || !password) {
  console.error('Usage: npm run admin:create-local -- <email> <password> "<Display name>"');
  process.exit(1);
}
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
  process.exit(1);
}
const host = new URL(url).hostname;
if (host !== "127.0.0.1" && host !== "localhost") {
  console.error(`Refusing to run: ${url} is not the local Supabase stack.`);
  process.exit(1);
}
if (password.length < 8) {
  console.error("Use a password of at least 8 characters.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: existing, error: profileError } = await supabase.from("profiles").select("id").maybeSingle();
if (profileError) {
  console.error("Could not read profiles:", profileError.message);
  process.exit(1);
}
if (existing) {
  console.error(`An admin already exists (user ${existing.id}). Only one admin is allowed.`);
  process.exit(1);
}

const { data: created, error: userError } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (userError) {
  console.error("Could not create the auth user:", userError.message);
  process.exit(1);
}

const { error: insertError } = await supabase
  .from("profiles")
  .insert({ id: created.user.id, display_name: displayName });
if (insertError) {
  await supabase.auth.admin.deleteUser(created.user.id);
  console.error("Could not create the admin profile:", insertError.message);
  process.exit(1);
}

console.log(`Local admin created: ${email} (user ${created.user.id}).`);
