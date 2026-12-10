import { checkSameOrigin } from "@/lib/api/admin-auth";
import { handle, ok } from "@/lib/api/http";
import { createSessionClient } from "@/lib/supabase/server";

// POST /api/admin/logout: ends the session on this device and clears the
// auth cookies. Safe to call when not signed in.
export const POST = handle("POST /api/admin/logout", async (request: Request) => {
  const crossSite = checkSameOrigin(request);
  if (crossSite) return crossSite;

  const supabase = await createSessionClient();
  await supabase.auth.signOut({ scope: "local" });
  return ok({ signed_out: true });
});
