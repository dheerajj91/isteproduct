import type { Metadata } from "next";

import { ContentEditor } from "../../../_components/ContentEditor";

export const metadata: Metadata = { title: "New story" };

export default function Page() {
  return <ContentEditor kindKey="stories" />;
}
