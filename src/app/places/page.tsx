import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";

export const metadata: Metadata = {
  title: "Places",
  description: "Cafes, food spots and hidden corners across Mumbai, picked by Gen Z Bombay.",
};

export default function PlacesPage() {
  return (
    <PageIntro
      title="Find your kind of place"
      doodle="chai"
      lede="Cafes, food spots and hidden corners across the city. Place listings and submissions are coming soon."
    />
  );
}
