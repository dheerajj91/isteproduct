import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

type Client = SupabaseClient<Database>;

export type ImageReference = { table: string; id: string };

/**
 * Lists the content rows that use an image path. Must be called with the
 * admin's session client: only the admin can see drafts and archived rows.
 */
export async function findImageReferences(supabase: Client, path: string): Promise<ImageReference[]> {
  const [areas, places, events, stories] = await Promise.all([
    supabase.from("areas").select("id").eq("image_path", path),
    supabase.from("places").select("id").eq("image_path", path),
    supabase.from("events").select("id").eq("image_path", path),
    supabase.from("stories").select("id").eq("cover_image_path", path),
  ]);
  const refs: ImageReference[] = [];
  for (const [table, result] of [
    ["areas", areas],
    ["places", places],
    ["events", events],
    ["stories", stories],
  ] as const) {
    if (result.error) throw result.error;
    for (const row of result.data) refs.push({ table, id: row.id });
  }
  return refs;
}

/**
 * Deletes an image from storage when no content uses it any more (after it
 * was replaced, or its content was deleted). Best effort: a failure is logged
 * and never breaks the request that triggered it.
 */
export async function deleteImageIfUnused(supabase: Client, path: string): Promise<void> {
  try {
    const refs = await findImageReferences(supabase, path);
    if (refs.length > 0) return;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    if (error) console.error(`[api] could not delete unused image ${path}:`, error);
  } catch (err) {
    console.error(`[api] image cleanup failed for ${path}:`, err);
  }
}
