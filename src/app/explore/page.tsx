import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";

export const metadata: Metadata = {
  title: "Explore",
  description: "Find your way around Mumbai, one stop at a time.",
};

export default function ExplorePage() {
  return (
    <PageIntro
      title="Explore the city"
      doodle="auto"
      lede="Find your way around Mumbai, one stop at a time. This page is coming soon."
    />
  );
}
