import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";
import { placeholderPages } from "@/content/site";

export const metadata: Metadata = { title: "Events | Mumbai Local" };

// Placeholder: the real page will be built in a later step.
export default function Page() {
  const { title, text } = placeholderPages.events;
  return <PlaceholderPage title={title} text={text} doodle="taxi" />;
}
