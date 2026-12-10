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

/** Main navigation, matching design v29 (Calendar added). Order here = order on screen.
    ("Submit a listing" is the separate button below: submitLink.) */
export const navLinks: NavLink[] = [
  { label: "Home", href: "/", icon: "star" },
  { label: "Events", href: "/events", icon: "taxi" },
  { label: "Calendar", href: "/calendar", icon: "calendar" },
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
  stations: { "/": "Churchgate", "/events": "Dadar", "/calendar": "Kurla", "/places": "Bandra", "/news": "Mumbai Central" } as Record<string, string>,
  otherStation: "Mumbai Central",
};

/** Hidden link that appears on the first Tab press (keyboard users). */
export const skipLink = "Skip to main content";

export const header = {
  myLocal: "My Local",
};

export const home = {
  alertLabel: "City alert (sample)",
  alertButtons: { next: "Next", close: "Close city alerts" },
  alertClosedToast: "City alerts closed",
  title: "Mumbai Local, by Gen Z Bombay",
  mapHint: "Tap a stop on the map to open its ticket.",
  mapLabel: "Illustrated map of Mumbai with eight stops",
  ticket: {
    topPlace: "Top place",
    nextEvent: "Next event",
    seePlaces: "See places here",
    seeEvents: "See events here",
    explore: (area: string) => `Explore ${area} →`, // link to the neighbourhood page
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

/** Share buttons on the Event, Place and News detail pages (PRD R15). */
export const share = {
  copy: "Copy link",
  share: "Share",
  copied: "Copied!",
  copiedForScreenReaders: "Link copied",
  // title = the event, place or story on the page
  copyLabel: (title: string) => `Copy link to ${title}`,
  shareLabel: (title: string) => `Share ${title}`,
  failed: "Signal fail hai, try again", // the design's wording when sharing fails
};

/** Passport: "I've been here" stamps, the stamp grid, streak and badges (design v16). */
export const passport = {
  title: "Mumbai Local Passport",
  stampButton: "I've been here",
  stampLabel: (place: string) => `I've been here: ${place}`,
  stamped: (place: string) => `Stamped: ${place}`,
  unstamped: (place: string) => `Stamp removed: ${place}`,
  // n = days in a row
  streak: (n: number) => (n ? `Streak: ${n} day${n === 1 ? "" : "s"} in a row` : "Streak: 0 days. Stamp or save a place today to start one."),
  stationStamped: "Stamped",
  stationNotYet: "Not yet",
  // Words printed on the round stamp
  stampTop: "MUMBAI LOCAL",
  stampBottom: "PASSPORT",
  badgesTitle: "Badges",
  unlocked: "Unlocked",
  locked: (rule: string, have: number, need: number) => `Locked: ${rule} (${have}/${need})`,
  badgeUnlocked: (names: string) => `Badge unlocked: ${names}`,
  // The badges, by id (the rules that count them are in src/lib/passport.ts)
  badges: {
    chai: { name: "Chai Connoisseur", rule: "Stamp 3 cafes" },
    bandra: { name: "Bandra Regular", rule: "Stamp 3 places in Bandra" },
    owl: { name: "Night Owl", rule: "Stamp 2 open-late places" },
    line: { name: "Full Line", rule: (n: number) => `Stamp a place in all ${n} stations` },
    xpl: { name: "Explorer", rule: "Stamp 10 places" },
  },
};

/** Neighbourhood pages (/neighbourhoods/[slug], PRD R4; not in the design). */
export const neighbourhoodPage = {
  backToMap: "← Back to the map",
  places: (area: string) => `Places in ${area}`,
  events: (area: string) => `Upcoming in ${area}`,
  news: (area: string) => `News from ${area}`,
  // Links to the full list pages, already filtered to this area
  allPlaces: "See all with filters →",
  allEvents: "See all with filters →",
  noPlaces: "No places here yet.",
  tellUs: "Spotted one? Tell us.", // links to /submit with this area chosen
  noEvents: "Nothing coming up here right now. Check back soon.",
  noNews: "No stories from here yet.",
  sampleNote: "All listings are fictional samples.",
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

/** Calendar page (/calendar). Text from design v29. */
export const calendarPage = {
  backToMap: "← Back to the map",
  title: "The city's timetable",
  /** The link to it in the Events page header */
  link: "Calendar view →",
  nextStation: { label: "Agla station: Places →", href: "/places" },

  /* Note at the top */
  nextHoliday: "★ Next holiday",
  nextEvent: "✿ Next event",
  noHolidays: "No more holidays listed",
  noHolidaysHint: "Check back soon",
  noEvents: "No upcoming events",
  noEventsHint: "Submit one from Places",
  /** "today", "tomorrow", "in 12 days" */
  inDays: (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`),

  /* Month header */
  previousMonth: "Previous month",
  nextMonth: "Next month",
  today: "Today",
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  gridLabel: (month: string) => `Days in ${month}`,
  keyboardHint: "Use the arrow keys to move between days, and Page Up or Page Down to change the month.",
  /** One caption per month, January first */
  captions: [
    "Patang uda, resolutions udao.",
    "Chai for two, please.",
    "Rang barse, kapde kharab.",
    "Aam season, no further questions.",
    "Hot, hotter, Mumbai.",
    "First rain. Chai. Window seat.",
    "Monsoon mode: ON.",
    "Ganpati bappa morya!",
    "Boarding the festive express.",
    "Garba nights, sore feet.",
    "Diyas, mithai and a lot of traffic.",
    "Last train of the year. Hop on.",
  ],

  /* Filters */
  filtersLabel: "Filter by event type",
  holidays: "★ Holidays",
  cityDays: "✿ City days",

  /* Holidays, city days and long weekends */
  publicHoliday: "Public holiday",
  cityDay: "City day",
  moonNote: "moon-based, may shift by a day",
  approxNote: "approximate, varies by a few days",
  daysOff: (n: number) => `${n} days off`,
  longWeekend: (n: number) => `Long weekend: ${n} days off`,
  longWeekendLabel: (n: number) => `long weekend, ${n} days off`,
  longWeekendRange: (from: string, to: string) => `${from} to ${to}`,
  planThis: "Plan this",

  /* Day panel and month list */
  pickADay: "Tap a day to see what is on.",
  eventCount: (n: number) => `${n} event${n === 1 ? "" : "s"}`,
  noEventsOnDay: "no events",
  more: (n: number) => `+${n} more`,
  nothingOn: "Nothing on yet, bhai.",
  submitOne: "Submit one",
  /** Groups used when a day has more than 4 events. Hours: from (inclusive) to (exclusive). */
  timesOfDay: [
    { label: "Morning", from: 0, to: 12 },
    { label: "Afternoon", from: 12, to: 16 },
    { label: "Evening", from: 16, to: 21 },
    { label: "Late night", from: 21, to: 25 },
  ],
  thisMonth: "This month",
  groupHeading: (label: string, n: number) => `${label} · ${n}`,
};

/** Places page (/places) and place detail pages (/places/[slug]). Text from design v16. */
export const placesPage = {
  backToMap: "← Back to the map",
  title: "Find your kind of place",
  // The round "station" badges come from the place categories in the data
  // (name + tagline). Only the last badge, "All places", is set here.
  allBadge: { label: "All places", tagline: "sab kuch" },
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
    // "Get directions" (opens Google Maps in a new tab). Not in design v29, so it uses our button style.
    directions: "Get directions ↗",
    directionsLabel: (name: string) => `Get directions to ${name} (opens in a new tab)`,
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
  seeAll: "See all",
  seeAllLabel: "See all stories",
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
};

/** "Page not found" (any address that doesn't exist). */
export const notFoundPage = {
  title: "Wrong platform, yaar",
  text: "This page doesn't exist, or it has moved. Hop back on the line.",
  back: "← Back to the map",
};

/** Submit a listing (/submit, PRD 5.4). Look from the design's "Spot something?" form. */
export const submitPage = {
  backToMap: "← Back to the map",
  title: "Spot something?",
  intro: "Know a place, event or story the city should hear about? Send it in. Our editors review every submission before it is published.",
  privacy:
    "We only use your contact details to ask about this submission. Nothing goes live until an editor approves it.",
  honeypot: "Leave this empty",
  required: "(required)",
  optional: "(optional)",
  fields: {
    name: "Your name",
    email: "Email",
    phone: "Phone",
    type: "What is it?",
    title: "Title",
    titleHint: "e.g. the place name or event name",
    description: "Description",
    descriptionHint: "What is it, why should people go, when is it open?",
    links: "Relevant links",
    linksHint: "Website, Instagram, tickets… one per line, up to 3.",
    area: "Neighbourhood",
    areaChoose: "Choose a neighbourhood",
    areaElsewhere: "Somewhere else in Mumbai",
    eventDate: "Event date",
    eventTime: "Start time",
    images: "Images or references",
    imagesHint: "Up to 3 images: JPG, PNG or WebP, max 5 MB each.",
    imagesButton: "Choose images",
    remove: (file: string) => `Remove ${file}`,
    removeShort: "Remove",
  },
  types: { event: "Event", place: "Place", news: "News or story", other: "Other" },
  counter: (n: number, max: number) => `${n}/${max}`,
  send: "Send for review",
  sending: "Sending…",
  errors: {
    summary: (n: number) => (n === 1 ? "Please fix 1 thing:" : `Please fix ${n} things:`),
    name: "Tell us your name (at least 2 characters).",
    nameLong: "Keep your name under 60 characters.",
    email: "Enter an email like name@example.com.",
    phone: "Enter a phone number with 7 to 15 digits, or leave it empty.",
    type: "Choose what you are telling us about.",
    title: "Give it a title (at least 3 characters).",
    titleLong: "Keep the title under 80 characters.",
    description: "Tell us a bit more (at least 20 characters).",
    descriptionLong: "The description can be 1000 characters at most.",
    links: "Links must start with http:// or https://.",
    linksMany: "Add up to 3 links.",
    area: "Choose a neighbourhood (or “Somewhere else in Mumbai”).",
    eventDate: "Choose the event date.",
    eventDatePast: "The event date can’t be in the past.",
    eventTime: "Choose the start time.",
    imagesMany: "You can add up to 3 images.",
    imageType: (file: string) => `${file} isn’t a JPG, PNG or WebP image.`,
    imageSize: (file: string) => `${file} is bigger than 5 MB.`,
    failed: "Sorry, that didn’t send. Please try again.",
  },
  success: {
    title: (name: string) => `Thanks, ${name}!`,
    text: "Our editorial team will review your submission before anything is published. We may contact you if we have questions.",
    savedLocally: "For now it is saved in this browser until the server is connected.",
    another: "Send another",
  },
};
