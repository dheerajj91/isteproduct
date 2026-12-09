import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/api/admin-auth";
import { dbError, handle, ok, pageMeta, readPagination } from "@/lib/api/http";

// GET /api/admin/enquiries?page=&limit=   (admin only)
// Submitted enquiries, newest first. Read through the admin's own session:
// RLS ("Admin can read enquiries") decides, not the service role.
export const GET = handle("GET /api/admin/enquiries", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const page = readPagination(request.nextUrl.searchParams, 50, 100);
  const { data, error, count } = await auth.supabase
    .from("enquiries")
    .select("id, name, email, phone, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .range(page.from, page.to);

  if (error) return dbError(error, "GET /api/admin/enquiries");
  return ok(data, { meta: pageMeta(page, count) });
});
