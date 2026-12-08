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

/** Main navigation, matching design v16. Order here = order on screen.
    ("Submit a listing" is the separate button below: submitLink.) */
export const navLinks: NavLink[] = [
  { label: "Home", href: "/", icon: "star" },
  { label: "Events", href: "/events", icon: "taxi" },
  { label: "Places", href: "/places", icon: "chai" },
  { label: "News", href: "/news", icon: "tiffin" },
];

/** Links hidden for now because they're not in design v16.
    Their pages still exist (/explore, /map). To show one again,
    move its line up into navLinks above. */
export const hiddenNavLinks: NavLink[] = [
  { label: "Explore", href: "/explore", icon: "arrow" },
  { label: "Interactive Map", href: "/map", icon: "map" },
];

export const submitLink = { label: "Submit a listing", href: "/submit" };

/** The yellow taxi that drives across the screen between pages. */
export const taxi = {
  fare: "Fare: ₹0, free ride, bhai",
  horn: "pom pom",
  // The destination board on the taxi roof, by the first part of the address
  stations: { "/": "Churchgate", "/events": "Dadar", "/places": "Bandra", "/news": "Mumbai Central" } as Record<string, string>,
  otherStation: "Mumbai Central",
};

export const header = {
  myLocal: "My Local",
};

export const home = {
  alertLabel: "City alert (sample)",
  alertButtons: { pause: "Pause", next: "Next", close: "Close city alerts" },
  title: "Mumbai Local, by Gen Z Bombay",
  mapHint: "Tap a stop on the map to open its ticket.",
  mapLabel: "Illustrated map of Mumbai with eight stops",
  timeOfDay: {
    label: "Time of day on the map",
    modes: { auto: "Auto", sunrise: "Sunrise", sunset: "Sunset", night: "Night" },
  },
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
    // Rotates every 6 seconds. `stop` = neighbourhood slug it points to on the map,
    // `noun` = how the "You're X km from this ..." line names it.
    messages: [
      { stop: "bandra", noun: "chai", text: "cutting chai at Bandstand, sea breeze and one very loud crow" },
      { stop: "colaba", noun: "sunrise", text: "Gateway of India at sunrise, only pigeons and photographers awake" },
      { stop: "dadar", noun: "flower market", text: "flower market madness outside Dadar station before 6am" },
      { stop: "lower-parel", noun: "filter coffee", text: "a mill chimney turned cafe, filter coffee and unlimited laptops" },
      { stop: "powai", noun: "golden hour", text: "the Powai lakeside jogging squad in matching sneakers" },
    ],
    showOnMap: "Show on map",
    whereAmI: "Where am I?",
    nearLabel: "I'm near…",
    nearPlaceholder: "Pick a station",
    privacy: "Your location stays in your browser. Nothing is sent or saved.",
  },
  cards: {
    events: { kicker: "Coming up", title: "Events", link: "All events →" },
    places: { kicker: "Find a spot", title: "Places", link: "Explore places →" },
    poll: { kicker: "Poll of the day", title: "Poll", link: "Vote below ↓" },
    plan: {
      kicker: "Weekend sorted",
      title: "Plan my Saturday",
      link: "Open my plan →",
    },
  },
  poll: {
    kicker: "POLL OF THE DAY",
    prefix: "Poll of the day: ",
    youPicked: "You picked",
    sampleResults: "Sample results:",
    leading: "leading",
    note: "Sample results: made-up baseline numbers plus your own vote, until a server is connected. One vote a day. New question tomorrow.",
  },
  fresh: { title: "Fresh from the city", link: "Read all stories →" },
};

export const myLocal = {
  title: "My Local",
  close: "Close My Local",
  empty: "Khaali dabba, bhai. Tap a heart on any place to keep it here.",
  remove: "Remove",
  sample: "sample",
  saved: "Saved to My Local",
  removed: "Removed from My Local",
  cleared: "Cleared My Local",
  nothingToClear: "Nothing to clear",
  clearAll: "Clear all",
  clearConfirm: "Remove everything?",
  clearYes: "Yes, clear",
  clearNo: "Keep",
  plan: {
    title: "Plan my Saturday",
    // n = number of saved places
    needMore: (n: number) => `Save 3 or 4 places to plan a day (you have ${n}).`,
    ordered: "Ordered south to north along the line.",
    latestFour: "Using your 4 latest saved places, ordered south to north.",
    slots: ["Morning", "Lunch", "Evening", "Night"],
    showOnMap: "Show on map",
    // Text on the homepage "Plan my Saturday" card
    cardTodo: (n: number) => `Save 3 places and get a Saturday route (${n}/3).`,
    cardReady: (n: number) => `Your route is ready: ${n} saved spots, one Saturday.`,
  },
};

/** The search box on the Events, Places and News pages (PRD R9; not in the design). */
export const search = {
  label: "Search",
  clear: "Clear search",
  placeholders: {
    event: "Search events, e.g. jazz",
    place: "Search places, e.g. chai",
    news: "Search stories, e.g. Colaba",
  },
  noMatch: (q: string) => `Kuch nahi mila for "${q}", bhai. Try another word.`,
  clearButton: "Clear search",
};

/** Events page (/events) and event detail pages (/events/[slug]). Text from design v16. */
export const eventsPage = {
  backToMap: "← Back to the map",
  title: "On the platform: events",
  filters: {
    type: "Type",
    allTypes: "All",
    area: "Area",
    allAreas: "All Mumbai",
    date: "Date",
    dates: { any: "Any date", wk: "This weekend", w7: "Next 7 days", m30: "Next 30 days" },
  },
  count: (n: number) => `${n} event${n === 1 ? "" : "s"} found`,
  empty: "Koi show nahi mila, bhai. Try All.",
  note: "All events are fictional samples.",
  going: "Going",
  goingCount: (n: number) => `${n} going`,
  youreGoing: (title: string) => `You're going to ${title}`,
  notGoing: "No longer going",
  addToCalendar: "Add to calendar",
  calendarDownloaded: "Calendar file downloaded",
  bookTickets: "Book tickets ↗",
  viewDetails: "View details",
  nextStation: { label: "Agla station: Places →", href: "/places" },
  detail: {
    back: "← All events",
    date: "Date",
    time: "Time",
    venue: "Venue",
    area: "Area",
    noBooking: "No booking needed. Just turn up.",
  },
};

/** Places page (/places) and place detail pages (/places/[slug]). Text from design v16. */
export const placesPage = {
  backToMap: "← Back to the map",
  title: "Find your kind of place",
  // The round "station" badges, in the design's order. category = the
  // category slug in the data; null = "All places".
  badges: [
    { category: "cafes", label: "Cafes", tagline: "chai, not tea" },
    { category: "restaurants", label: "Restaurants", tagline: "khaana khazana" },
    { category: "study-spaces", label: "Study spaces", tagline: "padhai chalu" },
    { category: "date-spots", label: "Date spots", tagline: "kuch kuch hota hai" },
    { category: "gaming-spaces", label: "Gaming spaces", tagline: "level up" },
    { category: "pet-friendly", label: "Pet-friendly", tagline: "paws and pav" },
    { category: "hidden-gems", label: "Hidden gems", tagline: "chhupa rustom" },
    { category: null, label: "All places", tagline: "sab kuch" },
  ] as { category: string | null; label: string; tagline: string }[],
  // Short label on each card, e.g. "CAFE · Colaba"
  cardLabels: {
    cafes: "Cafe", restaurants: "Food", "study-spaces": "Study", "date-spots": "Date spot",
    "gaming-spaces": "Gaming", "pet-friendly": "Pet-friendly", "hidden-gems": "Hidden gem", outdoors: "Outdoors",
  } as Record<string, string>,
  filtersLabel: "Filter places",
  filters: {
    free: "Free", u200: "Under ₹200", late: "Open late", wifi: "Wi-Fi",
    plugs: "Plugs", quiet: "Quiet", pet: "Pet-friendly", step: "Step-free access",
  },
  area: { label: "Area", all: "All Mumbai" },
  near: "Showing places near",
  clear: "clear",
  count: (shown: number, total: number, near: string) =>
    total === 0 ? `No places found${near}`
    : shown < total ? `Showing ${shown} of ${total} places${near}`
    : `${total} place${total === 1 ? "" : "s"} found${near}`,
  empty: "Kuch nahi mila, bhai. Try fewer filters.",
  reset: "Retake: reset filters",
  more: "Poori picture: show all places",
  sample: "Sample listing",
  tags: {
    openLate: "Open late", wifi: "Wi-Fi", plugs: "Plugs", pet: "Pet-friendly", step: "Step-free",
    noise: (n: string) => `Noise: ${n}`,
  },
  lateNote: (note: string) => `Community reported: ${note}. Check on the day, conditions change.`,
  footnote: "All places are fictional samples. Late-night notes are community reported, not a safety guarantee.",
  spot: {
    title: "Spot something?",
    text: "Know a place the city should? Send it in. Our editors review every submission before it is published.",
    button: "Submit a listing",
  },
  nextStation: { label: "Agla station: News →", href: "/news" },
  detail: {
    back: "← All places",
    category: "Category",
    area: "Neighbourhood",
    price: "Price",
    noise: "Noise",
  },
};

/** News page (/news) and story pages (/news/[slug]). Text from design v16. */
export const newsPage = {
  backToMap: "← Back to the map",
  title: "News from the line",
  browse: "Browse",
  browseLabel: "Browse categories",
  all: "All",
  // e.g. "Showing Local news: 2 of 3 stories and 1 update"
  count: (category: string | null, shown: number, total: number, updates: number) =>
    `Showing ${category ? `${category}: ` : ""}${shown}${total > shown ? ` of ${total}` : ""} ${total === 1 ? "story" : "stories"} and ${updates} ${updates === 1 ? "update" : "updates"}`,
  fresh: "Fresh stories",
  loadMore: "Picture abhi baaki hai (load more)",
  noStories: "Bhai, thoda aage. Nothing here yet, try another chip.",
  readTime: (min: number) => `${min} min read`,
  updates: {
    title: "Local updates",
    markRead: (n: number) => `Mark all read (${n})`,
    allRead: "All read",
    markedToast: "All updates marked read",
    newDot: "New",
    wholeCity: "All Mumbai",
    empty: "Nothing here yet. Agli train ka wait karo.",
  },
  nextStation: { label: "Agla station: Home →", href: "/" },
  detail: {
    back: "← All news",
    published: "Published",
    area: "Neighbourhood",
    category: "Category",
    readTime: "Read time",
  },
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
  submit: {
    title: "Spot something?",
    text: "Know a place the city should? Send it in. Our editors review every submission before it is published.",
  },
};
