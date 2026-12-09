import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";

export const metadata: Metadata = {
  title: "Events",
  description: "What's on across Mumbai: gigs, fairs, walks and screenings.",
};

export default function EventsPage() {
  return (
    <PageIntro
      title="On the platform: events"
      doodle="taxi"
      lede="What's on across Mumbai. The events listing is coming soon."
    />
  );
}
