import type { Metadata } from "next";

import { ContentEditor } from "../../../_components/ContentEditor";

export const metadata: Metadata = { title: "New place" };

export default function Page() {
  return <ContentEditor kindKey="places" />;
}
