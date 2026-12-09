import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { verifyAdmin } from "@/lib/api/admin-auth";
import { AdminShell } from "../_components/AdminShell";

// Every page in this folder is private. The check runs on the server for
// each request, with the same rule the /api/admin routes use:
//   no session         -> /admin/login
//   not the admin      -> /admin/login?error=not_admin
// (src/proxy.ts already redirects visitors without a session earlier.)
export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="adm-loading-screen">Checking your session…</div>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  const check = await verifyAdmin();
  if (check.status === "signed_out") redirect("/admin/login");
  if (check.status === "not_admin") redirect("/admin/login?error=not_admin");
  if (check.status === "error") throw new Error("Could not verify the administrator. Please try again.");

  const { user, profile } = check.admin;
  return <AdminShell admin={{ name: profile.display_name, email: user.email ?? "" }}>{children}</AdminShell>;
}
