import { requireAdmin } from "@/lib/api/admin-auth";
import { handle, ok } from "@/lib/api/http";

// GET /api/admin/me: who is signed in. 401 when signed out, 403 when the
// account is not the administrator. Use it to protect admin screens.
export const GET = handle("GET /api/admin/me", async (request: Request) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  return ok({ user: { id: auth.user.id, email: auth.user.email }, profile: auth.profile });
});
