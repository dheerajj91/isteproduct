import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";

export const metadata: Metadata = {
  title: "News",
  description: "Stories and updates from along the line.",
};

export default function NewsPage() {
  return (
    <PageIntro
      title="News from the line"
      doodle="tiffin"
      lede="Stories and updates from across Mumbai. The news feed is coming soon."
    />
  );
}
