import type { Metadata } from "next";

import { ContentEditor } from "../../../_components/ContentEditor";

export const metadata: Metadata = { title: "New event" };

export default function Page() {
  return <ContentEditor kindKey="events" />;
}
