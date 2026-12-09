import type { Metadata } from "next";

import { ContentEditor } from "../../../_components/ContentEditor";

// Admin edit pages render per request behind a login, so they opt out of
// instant-navigation prerendering. (Also needed because the public root
// layout's Nav reads usePathname() outside <Suspense>, which Next.js rejects
// on routes with dynamic params.)
export const instant = false;

export const metadata: Metadata = { title: "Edit story" };

export default async function Page({ params }: PageProps<"/admin/stories/[id]">) {
  const { id } = await params;
  // key: a fresh form when moving between items
  return <ContentEditor key={id} kindKey="stories" id={id} />;
}
