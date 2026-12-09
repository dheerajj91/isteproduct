import type { Metadata } from "next";

import { ContentEditor } from "../../../_components/ContentEditor";

export const metadata: Metadata = { title: "New alert" };

export default function Page() {
  return <ContentEditor kindKey="alerts" />;
}
