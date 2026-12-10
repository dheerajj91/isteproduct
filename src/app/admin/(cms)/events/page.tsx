import type { Metadata } from "next";

import { ContentList } from "../../_components/ContentList";

export const metadata: Metadata = { title: "Events" };

export default function Page() {
  return <ContentList kindKey="events" />;
}
