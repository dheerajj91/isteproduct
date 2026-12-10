import type { DoodleName } from "@/components/icons/Doodle";

export const SITE = {
  name: "Mumbai Local",
  title: "Mumbai Local – मुंबई",
  description:
    "Mumbai Local, by Gen Z Bombay. Your city. Your next stop: events, places and news from across Mumbai.",
  // Placeholder carried over from the prototype; replace before launch.
  contactEmail: "hello@mumbailocal.example",
} as const;

export type NavItem = {
  href: "/" | "/explore" | "/events" | "/places" | "/news";
  label: string;
  doodle: DoodleName;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", doodle: "star" },
  { href: "/explore", label: "Explore", doodle: "auto" },
  { href: "/events", label: "Events", doodle: "taxi" },
  { href: "/places", label: "Places", doodle: "chai" },
  { href: "/news", label: "News", doodle: "tiffin" },
];
