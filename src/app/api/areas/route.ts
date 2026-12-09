import { connection } from "next/server";

import { dbError, handle, ok } from "@/lib/api/http";
import { AREA_COLUMNS, toPublicArea } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/areas: all eight Mumbai Local areas, in map order.
export const GET = handle("GET /api/areas", async () => {
  await connection(); // always read fresh data at request time

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("areas")
    .select(AREA_COLUMNS)
    .order("display_order", { ascending: true });

  if (error) return dbError(error, "GET /api/areas");
  return ok(data.map(toPublicArea));
});
