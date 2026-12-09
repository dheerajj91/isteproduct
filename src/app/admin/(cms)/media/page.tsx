import type { Metadata } from "next";

import { MediaLibrary } from "../../_components/MediaLibrary";

export const metadata: Metadata = { title: "Media" };

export default function Page() {
  return <MediaLibrary />;
}
