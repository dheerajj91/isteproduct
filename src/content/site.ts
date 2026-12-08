/*
  SITE TEXT — headings, taglines and link names in one place.
  Change the words here; the components pick them up automatically.
  (Listings like events, places and news are NOT here: they come from
  the data layer in src/lib/data.ts.)
*/
import type { DoodleName } from "@/components/ui/Doodle";

export type NavLink = { label: string; href: string; icon: DoodleName };

export const brand = {
  name: "Mumbai Local",
  by: "Gen Z Bombay",
  marathiCity: "मुंबई",
  marathiLocal: "लोकल",
  tagline: "Your city. Your next stop.",
  taglineMarathi: "आपली मुंबई, तुमचा पुढचा थांबा.",
};

/** Main navigation (PRD 5.1 + Places). Order here = order on screen. */
export const navLinks: NavLink[] = [
  { label: "Home", href: "/", icon: "star" },
  { label: "Explore", href: "/explore", icon: "arrow" },
  { label: "Interactive Map", href: "/map", icon: "map" },
  { label: "News", href: "/news", icon: "tiffin" },
  { label: "Events", href: "/events", icon: "taxi" },
  { label: "Places", href: "/places", icon: "chai" },
];

export const submitLink = { label: "Submit a listing", href: "/submit" };

export const header = {
  myLocal: "My Local",
  openMenu: "Open menu",
  closeMenu: "Close menu",
};

export const home = {
  alertLabel: "City alert (sample)",
  alertButtons: { pause: "Pause", next: "Next", close: "Close city alerts" },
  title: "Mumbai Local, by Gen Z Bombay",
  mapHint: "Tap a stop on the map to open its ticket.",
  mapLabel: "Illustrated map of Mumbai with eight stops",
  timeOfDay: ["Auto", "Sunrise", "Sunset", "Night"],
  ticket: {
    topPlace: "Top place",
    nextEvent: "Next event",
    seePlaces: "See places here",
    seeEvents: "See events here",
    close: "Close station ticket",
    none: "Nothing yet",
  },
  gossip: {
    kicker: "GOSSIP BLAST · JUST IN",
    text: "Spotted: cutting chai at Bandstand, sea breeze and one very loud crow.",
    showOnMap: "Show on map",
    whereAmI: "Where am I?",
  },
  cards: {
    events: { kicker: "Coming up", title: "Events", link: "All events →" },
    places: { kicker: "Find a spot", title: "Places", link: "Explore places →" },
    poll: { kicker: "Poll of the day", title: "Poll", link: "Vote below ↓" },
    plan: {
      kicker: "Weekend sorted",
      title: "Plan my Saturday",
      text: "Save 3 places and get a Saturday route (0/3).",
      link: "Open my plan →",
    },
  },
  poll: {
    kicker: "POLL OF THE DAY",
    question: "Vada pav or sandwich?",
    optionA: "Vada pav",
    optionB: "Sandwich",
  },
  fresh: { title: "Fresh from the city", link: "Read all stories →" },
};

export const footer = {
  dropOff: "Dadar pe utarna hai.",
  contact: { label: "Contact", href: "mailto:hello@mumbailocal.example" },
  backToTop: "Back to top",
  lastTrain: "Last train at 12:47 am. Miss it and it's an auto, bhai.",
};

/** Text for the pages we haven't built yet. */
export const placeholderPages = {
  backLink: "← Back to the map",
  comingSoon: "This page is coming soon.",
  explore: { title: "Explore", text: "One feed for news, events, places and hidden gems." },
  map: { title: "Interactive Map", text: "Pick a neighbourhood, then a category, then a listing." },
  news: { title: "News from the line", text: "Local news, new openings and community stories." },
  events: { title: "On the platform: events", text: "Concerts, hackathons, workshops and more." },
  places: { title: "Find your kind of place", text: "Cafes, study spaces, date spots and hidden gems." },
  submit: {
    title: "Spot something?",
    text: "Know a place the city should? Send it in. Our editors review every submission before it is published.",
  },
};
