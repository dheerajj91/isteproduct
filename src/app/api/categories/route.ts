import type { NextRequest } from "next/server";

import { dbError, handle, ok, ParamError } from "@/lib/api/http";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/categories?type=place|event
// All categories (for filter menus), sorted by name.
export const GET = handle("GET /api/categories", async (request: NextRequest) => {
  const type = request.nextUrl.searchParams.get("type");
  if (type !== null && type !== "place" && type !== "event") {
    throw new ParamError("type", '"type" must be "place" or "event".');
  }

  const supabase = createPublicClient();
  let query = supabase.from("categories").select("id, name, slug, category_type");
  if (type) query = query.eq("category_type", type);

  const { data, error } = await query.order("name", { ascending: true });
  if (error) return dbError(error, "GET /api/categories");
  return ok(data);
});
