/*
  DUMMY DATA — fictional samples until the real database exists.

  IMPORTANT: pages and components must NOT import this file directly.
  Always use the functions in src/lib/data.ts (getEvents(), getPlaces() ...).
  Later we only change data.ts to read from the database; nothing else.
*/
import type {
  Alert,
  Category,
  EventItem,
  Holiday,
  Neighbourhood,
  NewsItem,
  Place,
  Poll,
} from "@/lib/types";

/* ---------------- Neighbourhoods (PRD 5.1: the 8 launch areas) ---------------- */
export const neighbourhoods: Neighbourhood[] = [
  {
    id: "n1",
    name: "Colaba",
    shortName: "Colaba",
    slug: "colaba",
    nameMarathi: "कुलाबा",
    region: "South Mumbai",
    description:
      "Causeway bargains, Gateway of India at sunrise and chai at a corner Irani cafe.",
    coordinates: { lat: 18.9067, lng: 72.8147 },
    mapPosition: { x: 268, y: 590, labelSide: "right" },
  },
  {
    id: "n2",
    name: "Fort / Kala Ghoda",
    shortName: "Kala Ghoda",
    slug: "fort-kala-ghoda",
    nameMarathi: "फोर्ट / काला घोडा",
    region: "South Mumbai",
    description:
      "Galleries, bookshops and Victorian Gothic walks. The Kala Ghoda Arts Festival takes over each February.",
    coordinates: { lat: 18.9285, lng: 72.8312 },
    mapPosition: { x: 262, y: 540, labelSide: "right" },
  },
  {
    id: "n3",
    name: "Bandra",
    shortName: "Bandra",
    slug: "bandra",
    nameMarathi: "वांद्रे",
    region: "Western suburbs",
    description:
      "Bandstand, Carter Road, street art and a cafe on every lane. Where Gen Z Bombay hangs out.",
    coordinates: { lat: 19.0596, lng: 72.8295 },
    mapPosition: { x: 212, y: 340, labelSide: "right" },
  },
  {
    id: "n4",
    name: "Juhu",
    shortName: "Juhu",
    slug: "juhu",
    nameMarathi: "जुहू",
    region: "Western suburbs",
    description:
      "Beach walks, pav bhaji stalls and cricket on the sand. Best at sunset, kulfi in hand.",
    coordinates: { lat: 19.0988, lng: 72.8267 },
    mapPosition: { x: 180, y: 285, labelSide: "left" },
  },
  {
    id: "n5",
    name: "Andheri",
    shortName: "Andheri",
    slug: "andheri",
    nameMarathi: "अंधेरी",
    region: "Western suburbs",
    description:
      "Studios, Versova's fishing village and Lokhandwala shopping. Also where most flights land.",
    coordinates: { lat: 19.1197, lng: 72.8464 },
    mapPosition: { x: 240, y: 260, labelSide: "right" },
  },
  {
    id: "n6",
    name: "Dadar",
    shortName: "Dadar",
    slug: "dadar",
    nameMarathi: "दादर",
    region: "Central Mumbai",
    description:
      "A busy rail junction with a flower market and Shivaji Park nearby. Mumbai at full speed.",
    coordinates: { lat: 19.0178, lng: 72.8478 },
    mapPosition: { x: 242, y: 410, labelSide: "right" },
  },
  {
    id: "n7",
    name: "Lower Parel",
    shortName: "Lower Parel",
    slug: "lower-parel",
    nameMarathi: "लोअर परेल",
    region: "Central Mumbai",
    description:
      "Old mill compounds turned cafes, offices and late nights. Industrial bones, new energy.",
    coordinates: { lat: 18.9953, lng: 72.8301 },
    mapPosition: { x: 250, y: 470, labelSide: "right" },
  },
  {
    id: "n8",
    name: "Powai",
    shortName: "Powai",
    slug: "powai",
    nameMarathi: "पवई",
    region: "Northeast Mumbai",
    description:
      "Lakeside walks, IIT Bombay and cafes with a water view. Calmer than the coast.",
    coordinates: { lat: 19.1176, lng: 72.906 },
    mapPosition: { x: 400, y: 215, labelSide: "right" },
  },
];

/* ---------------- Categories (PRD 5.1) ----------------
   Three top-level categories, each with child categories. A child can have
   its own children too (parentId = the parent's id, e.g. "places/cafes").
   The order here is the order of the badges/chips on the pages.
   To add a new category, add one line here: no page changes needed. */
const top = (id: string, name: string, contentType: Category["contentType"]): Category => ({
  id,
  name,
  slug: id,
  parentId: null,
  contentType,
});
type Extra = Pick<Category, "shortName" | "tagline" | "cardLabel">;
const child = (parentId: string, name: string, slug: string, contentType: Category["contentType"], extra: Extra = {}): Category => ({
  id: `${parentId}/${slug}`,
  name,
  slug,
  parentId,
  contentType,
  ...extra,
});

export const categories: Category[] = [
  top("places", "Places", "place"),
  child("places", "Cafes", "cafes", "place", { tagline: "chai, not tea", cardLabel: "Cafe" }),
  child("places", "Restaurants", "restaurants", "place", { tagline: "khaana khazana", cardLabel: "Food" }),
  child("places", "Study spaces", "study-spaces", "place", { tagline: "padhai chalu", cardLabel: "Study" }),
  child("places", "Date spots", "date-spots", "place", { tagline: "kuch kuch hota hai", cardLabel: "Date spot" }),
  child("places", "Gaming spaces", "gaming-spaces", "place", { tagline: "level up", cardLabel: "Gaming" }),
  child("places", "Pet-friendly places", "pet-friendly", "place", { shortName: "Pet-friendly", tagline: "paws and pav", cardLabel: "Pet-friendly" }),
  child("places", "Hidden gems", "hidden-gems", "place", { tagline: "chhupa rustom", cardLabel: "Hidden gem" }),

  top("events", "Events", "event"),
  child("events", "Concerts", "concerts", "event"),
  child("events", "Hackathons", "hackathons", "event"),
  child("events", "College events", "college-events", "event"),
  child("events", "Workshops", "workshops", "event"),
  child("events", "Exhibitions", "exhibitions", "event"),
  child("events", "Stand-up", "stand-up", "event"),
  child("events", "Performances", "performances", "event"),
  child("events", "Community meetups", "community-meetups", "event"),

  top("news", "News", "news"),
  child("news", "Local news", "local-news", "news"),
  child("news", "New openings", "new-openings", "news"),
  child("news", "Community stories", "community-stories", "news"),
  child("news", "Cultural developments", "cultural-developments", "news"),
  child("news", "City disruptions", "city-disruptions", "news"),
];

/* ---------------- News (8 items) ---------------- */
export const news: NewsItem[] = [
  {
    id: "news1", type: "news", status: "published",
    title: "Marine Drive at 7pm", slug: "marine-drive-at-7pm",
    description: "And other little joys of Bombay.",
    body: "Sample story. The sea wall fills up, the sky turns orange and everyone is suddenly a photographer.",
    areaSlug: "fort-kala-ghoda", categorySlug: "community-stories",
    image: null, publishedAt: "2026-12-07", readMinutes: 4,
  },
  {
    id: "news2", type: "news", status: "published",
    title: "Colaba for the win", slug: "colaba-for-the-win",
    description: "Three new cafes open on the Causeway this month.",
    body: "Sample story about new cafes opening in Colaba.",
    areaSlug: "colaba", categorySlug: "new-openings",
    image: null, publishedAt: "2026-12-06", readMinutes: 3,
  },
  {
    id: "news3", type: "news", status: "published",
    title: "Art Deco in Mumbai", slug: "art-deco-in-mumbai",
    description: "A walk past the city's curved balconies and sunburst gates.",
    body: "Sample story about Art Deco buildings around Oval Maidan and Colaba.",
    areaSlug: "colaba", categorySlug: "cultural-developments",
    image: null, publishedAt: "2026-12-05", readMinutes: 6,
  },
  {
    id: "news4", type: "news", status: "published",
    title: "Your Saturday commute, explained", slug: "saturday-commute-explained",
    description: "Weekend block on the Central Line: what runs and what doesn't.",
    body: "Sample story about a weekend maintenance block near Dadar.",
    areaSlug: "dadar", categorySlug: "city-disruptions",
    image: null, publishedAt: "2026-12-05", readMinutes: 5,
  },
  {
    id: "news5", type: "news", status: "published",
    title: "Juhu gets a new beachside bakery", slug: "juhu-beachside-bakery",
    description: "Warm pao and sea breeze, opening this weekend.",
    body: "Sample story about a bakery opening near Juhu beach.",
    areaSlug: "juhu", categorySlug: "new-openings",
    image: null, publishedAt: "2026-12-04", readMinutes: 3,
  },
  {
    id: "news6", type: "news", status: "published",
    title: "Versova clean-up crew needs hands", slug: "versova-clean-up-crew",
    description: "Sunday morning beach clean-up, gloves provided.",
    body: "Sample story about a community beach clean-up in Versova.",
    areaSlug: "andheri", categorySlug: "community-stories",
    image: null, publishedAt: "2026-12-03", readMinutes: 4,
  },
  {
    id: "news7", type: "news", status: "published",
    title: "Hill Road gets wider footpaths", slug: "hill-road-wider-footpaths",
    description: "Bandra's busiest shopping street is easier to walk.",
    body: "Sample story about footpath works on Hill Road, Bandra.",
    areaSlug: "bandra", categorySlug: "local-news",
    image: null, publishedAt: "2026-12-02", readMinutes: 3,
  },
  {
    id: "news8", type: "news", status: "published",
    title: "Powai lake walking track reopens", slug: "powai-lake-track-reopens",
    description: "New lights, new benches and the herons are back.",
    body: "Sample story about the Powai lake promenade reopening.",
    areaSlug: "powai", categorySlug: "local-news",
    image: null, publishedAt: "2026-12-01", readMinutes: 2,
  },
];

/* ---------------- Events (8 items) ---------------- */
export const events: EventItem[] = [
  {
    id: "ev1", type: "event", status: "published",
    title: "Mill Chimney Jazz Night", slug: "mill-chimney-jazz-night",
    description: "Live jazz inside an old textile mill.",
    body: "Sample event.",
    areaSlug: "lower-parel", categorySlug: "performances",
    image: null, publishedAt: "2026-12-01",
    eventDate: "2026-12-10", time: "20:00", venue: "The Old Mill Yard",
    bookingUrl: "https://example.com/book/jazz-night", expiresAt: "2026-12-11", goingCount: 97,
  },
  {
    id: "ev2", type: "event", status: "published",
    title: "Sea-Wall Sunset Sessions", slug: "sea-wall-sunset-sessions",
    description: "Acoustic sets as the sun drops into the sea.",
    body: "Sample event.",
    areaSlug: "bandra", categorySlug: "concerts",
    image: null, publishedAt: "2026-12-02",
    eventDate: "2026-12-12", time: "18:30", venue: "Bandstand Amphitheatre",
    bookingUrl: "https://example.com/book/sunset-sessions", expiresAt: "2026-12-13", goingCount: 142,
  },
  {
    id: "ev3", type: "event", status: "published",
    title: "Warli Painting for Beginners", slug: "warli-painting-for-beginners",
    description: "Learn the basics of Warli art in two hours.",
    body: "Sample event.",
    areaSlug: "fort-kala-ghoda", categorySlug: "workshops",
    image: null, publishedAt: "2026-12-02",
    eventDate: "2026-12-13", time: "11:00", venue: "Kala Ghoda Studio",
    bookingUrl: "https://example.com/book/warli", expiresAt: "2026-12-14", goingCount: 36,
  },
  {
    id: "ev4", type: "event", status: "published",
    title: "Art Deco Through the Lens", slug: "art-deco-through-the-lens",
    description: "A photo exhibition of Mumbai's Art Deco facades.",
    body: "Sample event.",
    areaSlug: "colaba", categorySlug: "exhibitions",
    image: null, publishedAt: "2026-12-03",
    eventDate: "2026-12-15", time: "10:00", venue: "Causeway Gallery",
    bookingUrl: null, expiresAt: "2026-12-22", goingCount: 54,
  },
  {
    id: "ev5", type: "event", status: "published",
    title: "Local Train Hack 24", slug: "local-train-hack-24",
    description: "24 hours to build something for Mumbai commuters.",
    body: "Sample event.",
    areaSlug: "powai", categorySlug: "hackathons",
    image: null, publishedAt: "2026-12-03",
    eventDate: "2026-12-17", time: "09:00", venue: "Lakeside Innovation Hub",
    bookingUrl: "https://example.com/book/train-hack", expiresAt: "2026-12-18", goingCount: 88,
  },
  {
    id: "ev6", type: "event", status: "published",
    title: "Last Local Laughs", slug: "last-local-laughs",
    description: "Stand-up night about missing the last train.",
    body: "Sample event.",
    areaSlug: "juhu", categorySlug: "stand-up",
    image: null, publishedAt: "2026-12-04",
    eventDate: "2026-12-19", time: "21:00", venue: "Juhu Beach Cafe Stage",
    bookingUrl: "https://example.com/book/last-local-laughs", expiresAt: "2026-12-20", goingCount: 61,
  },
  {
    id: "ev7", type: "event", status: "published",
    title: "Flower Market Photo Walk", slug: "flower-market-photo-walk",
    description: "Early-morning photo walk through the marigold stalls.",
    body: "Sample event.",
    areaSlug: "dadar", categorySlug: "community-meetups",
    image: null, publishedAt: "2026-12-04",
    eventDate: "2026-12-20", time: "06:30", venue: "Dadar flower market gate",
    bookingUrl: null, expiresAt: "2026-12-21", goingCount: 24,
  },
  {
    id: "ev8", type: "event", status: "published",
    title: "Beat the Heat College Fest", slug: "beat-the-heat-college-fest",
    description: "Inter-college music, dance and food stalls.",
    body: "Sample event.",
    areaSlug: "andheri", categorySlug: "college-events",
    image: null, publishedAt: "2026-12-05",
    eventDate: "2027-01-09", time: "16:00", venue: "Andheri Sports Complex",
    bookingUrl: "https://example.com/book/college-fest", expiresAt: "2027-01-10", goingCount: 310,
  },
];

/* ---------------- Places (16 items, 2 per neighbourhood; from design v16) ----------------
   Each place fills in only what's special about it; place() adds the rest
   (published, no photo yet, no Wi-Fi/plugs/etc. unless set).               */
type PlaceInput = Pick<Place, "id" | "title" | "slug" | "description" | "areaSlug" | "categorySlug" | "priceRange" | "noise" | "address"> &
  Partial<Pick<Place, "openLateNote" | "wifi" | "plugs" | "petFriendly" | "stepFree" | "publishedAt">>;
const LATE_STATION = "station within 5 min walk";
const LATE_ROAD = "main road nearby";
const place = (p: PlaceInput): Place => ({
  type: "place", status: "published", image: null, body: "Sample place.", publishedAt: "2026-12-05",
  openLateNote: null, wifi: false, plugs: false, petFriendly: false, stepFree: false,
  ...p,
});

export const places: Place[] = [
  // The first 8 are shown on the homepage and the map tickets (keep their ids: My Local saves them).
  place({ id: "pl1", title: "Irani Bun Maska Club", slug: "irani-bun-maska-club", description: "Bun maska and keema under slow ceiling fans.",
    areaSlug: "colaba", categorySlug: "restaurants", priceRange: "Under ₹200", noise: "buzzy", openLateNote: LATE_STATION, publishedAt: "2026-12-01",
    address: "https://www.google.com/maps/search/?api=1&query=Irani+Bun+Maska+Club+Colaba+Mumbai" }),
  place({ id: "pl2", title: "The Inkwell Reading Room", slug: "inkwell-reading-room", description: "Silent shelves and sunlit tables.",
    areaSlug: "fort-kala-ghoda", categorySlug: "study-spaces", priceRange: "₹200-500", noise: "quiet", wifi: true, plugs: true, stepFree: true, publishedAt: "2026-12-01",
    address: "https://www.google.com/maps/search/?api=1&query=The+Inkwell+Reading+Room+Fort+Mumbai" }),
  place({ id: "pl3", title: "Alley Pao Bakery", slug: "alley-pao-bakery", description: "Warm pao behind a church wall.",
    areaSlug: "bandra", categorySlug: "hidden-gems", priceRange: "Under ₹200", noise: "quiet", publishedAt: "2026-12-02",
    address: "https://www.google.com/maps/search/?api=1&query=Alley+Pao+Bakery+Bandra+Mumbai" }),
  place({ id: "pl4", title: "Sand & Kulfi Cart", slug: "sand-and-kulfi-cart", description: "Beach walk, shared kulfi, no reservations.",
    areaSlug: "juhu", categorySlug: "date-spots", priceRange: "Under ₹200", noise: "buzzy", openLateNote: LATE_ROAD, petFriendly: true, publishedAt: "2026-12-02",
    address: "https://www.google.com/maps/search/?api=1&query=Sand+%26+Kulfi+Cart+Juhu+Mumbai" }),
  place({ id: "pl5", title: "Respawn Retro Arcade", slug: "respawn-retro-arcade", description: "Retro cabinets and weekend LAN nights.",
    areaSlug: "andheri", categorySlug: "gaming-spaces", priceRange: "₹200-500", noise: "loud", openLateNote: LATE_STATION, wifi: true, plugs: true, stepFree: true, publishedAt: "2026-12-03",
    address: "https://www.google.com/maps/search/?api=1&query=Respawn+Retro+Arcade+Andheri+Mumbai" }),
  place({ id: "pl6", title: "Marigold Chai Stop", slug: "marigold-chai-stop", description: "5am chai beside the flower market.",
    areaSlug: "dadar", categorySlug: "cafes", priceRange: "Under ₹200", noise: "buzzy", publishedAt: "2026-12-03",
    address: "https://www.google.com/maps/search/?api=1&query=Marigold+Chai+Stop+Dadar+Mumbai" }),
  place({ id: "pl7", title: "Mill Chimney Coffee", slug: "mill-chimney-coffee", description: "Filter coffee inside an old mill.",
    areaSlug: "lower-parel", categorySlug: "cafes", priceRange: "₹200-500", noise: "quiet", wifi: true, plugs: true, stepFree: true, publishedAt: "2026-12-04",
    address: "https://www.google.com/maps/search/?api=1&query=Mill+Chimney+Coffee+Lower+Parel+Mumbai" }),
  place({ id: "pl8", title: "Paws by the Lake", slug: "paws-by-the-lake", description: "Water bowls, lake breeze, very good boys.",
    areaSlug: "powai", categorySlug: "pet-friendly", priceRange: "₹200-500", noise: "buzzy", wifi: true, plugs: true, petFriendly: true, publishedAt: "2026-12-04",
    address: "https://www.google.com/maps/search/?api=1&query=Paws+by+the+Lake+Powai+Mumbai" }),

  // The design's other 8 sample places
  place({ id: "pl9", title: "Cutting Chai Co. No. 9", slug: "cutting-chai-co-no-9", description: "Steel glasses, corner stools, sea air.",
    areaSlug: "colaba", categorySlug: "cafes", priceRange: "Under ₹200", noise: "buzzy",
    address: "https://www.google.com/maps/search/?api=1&query=Cutting+Chai+Co.+No.+9+Colaba+Mumbai" }),
  place({ id: "pl10", title: "Gallery Steps Mural Wall", slug: "gallery-steps-mural-wall", description: "Free murals and a staircase with a view.",
    areaSlug: "fort-kala-ghoda", categorySlug: "hidden-gems", priceRange: "Free", noise: "buzzy",
    address: "https://www.google.com/maps/search/?api=1&query=Gallery+Steps+Mural+Wall+Fort+Mumbai" }),
  place({ id: "pl11", title: "Paint & Chai Terrace", slug: "paint-and-chai-terrace", description: "Rooftop chai with street-art views.",
    areaSlug: "bandra", categorySlug: "cafes", priceRange: "₹200-500", noise: "buzzy", openLateNote: LATE_ROAD, wifi: true, plugs: true, petFriendly: true,
    address: null }),
  place({ id: "pl12", title: "Bandstand Bench Club", slug: "bandstand-bench-club", description: "Sea-wall sunsets and free buskers.",
    areaSlug: "bandra", categorySlug: "hidden-gems", priceRange: "Free", noise: "buzzy", openLateNote: LATE_ROAD, petFriendly: true,
    address: "https://www.google.com/maps/search/?api=1&query=Bandstand+Bench+Club+Bandra+Mumbai" }),
  place({ id: "pl13", title: "Paws on Sand Cafe", slug: "paws-on-sand-cafe", description: "Water bowls, sea breeze, very good boys.",
    areaSlug: "juhu", categorySlug: "pet-friendly", priceRange: "₹200-500", noise: "buzzy", wifi: true, plugs: true, petFriendly: true,
    address: "https://www.google.com/maps/search/?api=1&query=Paws+on+Sand+Cafe+Juhu+Mumbai" }),
  place({ id: "pl14", title: "Versova Thali House", slug: "versova-thali-house", description: "Fishing-village thali, no menu cards.",
    areaSlug: "andheri", categorySlug: "restaurants", priceRange: "₹200-500", noise: "buzzy",
    address: null }),
  place({ id: "pl15", title: "Shivaji Park Study Nook", slug: "shivaji-park-study-nook", description: "Quiet benches and a long park view.",
    areaSlug: "dadar", categorySlug: "study-spaces", priceRange: "Free", noise: "quiet", stepFree: true,
    address: "https://www.google.com/maps/search/?api=1&query=Shivaji+Park+Study+Nook+Dadar+Mumbai" }),
  place({ id: "pl16", title: "Roll & Noodle Board Game Cafe", slug: "roll-and-noodle-board-game-cafe", description: "Board games and noodles till 1am.",
    areaSlug: "lower-parel", categorySlug: "gaming-spaces", priceRange: "₹200-500", noise: "buzzy", openLateNote: LATE_STATION, wifi: true, plugs: true, stepFree: true,
    address: "https://www.google.com/maps/search/?api=1&query=Roll+%26+Noodle+Board+Game+Cafe+Lower+Parel+Mumbai" }),
];

/* ---------------- Polls (one per day, repeating; from design v16) ---------------- */
export const polls: Poll[] = [
  { id: "poll1", question: "Vada pav or sandwich?", options: ["Vada pav", "Sandwich"], baseCounts: [412, 288] },
  { id: "poll2", question: "Chai or coffee?", options: ["Chai", "Coffee"], baseCounts: [455, 301] },
  { id: "poll3", question: "Local train or cab?", options: ["Local train", "Cab"], baseCounts: [367, 249] },
  { id: "poll4", question: "Marine Drive or Bandstand?", options: ["Marine Drive", "Bandstand"], baseCounts: [338, 352] },
  { id: "poll5", question: "Monsoon or winter?", options: ["Monsoon", "Winter"], baseCounts: [396, 274] },
  { id: "poll6", question: "Window seat or door-side?", options: ["Window seat", "Door-side"], baseCounts: [421, 263] },
  { id: "poll7", question: "Kulfi or ice gola?", options: ["Kulfi", "Ice gola"], baseCounts: [309, 330] },
];

/* ---------------- City alerts ---------------- */
/* ---------------- City alerts / local updates ----------------
   Short, time-limited notices (PRD "Alerts"). Shown in the homepage alert
   bar and in the "Local updates" column on /news.
   topic = a news category slug, so the News chips filter them too.
   Updates from the last 2 days get a "new" dot on /news.             */
export const alerts: Alert[] = [
  {
    id: "al1", title: "Western Line delay",
    message: "Western Line: 8 min delay at Dadar, signal check. Normal service expected by 6:40 pm.",
    areaSlug: "dadar", validFrom: "2026-12-08", validUntil: "2027-12-31", topic: "city-disruptions",
  },
  {
    id: "al2", title: "Rain",
    message: "Light rain likely in the western suburbs this evening. Carry a chhatri.",
    areaSlug: null, validFrom: "2026-12-07", validUntil: "2027-12-31", topic: "city-disruptions",
  },
  {
    id: "al3", title: "Road closure",
    message: "Marine Drive: Sunday morning walk, road closed to cars until 10 am.",
    areaSlug: null, validFrom: "2026-12-05", validUntil: "2027-12-31", topic: "local-news",
  },
  {
    id: "al4", title: "Book fair stalls go up at Kala Ghoda",
    message: "Sample update: the winter book fair opens this weekend near the museum.",
    areaSlug: "fort-kala-ghoda", validFrom: "2026-12-07", validUntil: "2027-12-31", topic: "cultural-developments",
  },
  {
    id: "al5", title: "New chai window on Chapel Road",
    message: "Sample update: a hole-in-the-wall chai stall opens behind the church, 7 am to 11 pm.",
    areaSlug: "bandra", validFrom: "2026-12-04", validUntil: "2027-12-31", topic: "new-openings",
  },
  {
    id: "al6", title: "Beach clean-up needs hands",
    message: "Sample update: volunteers wanted at Versova beach, Sunday 7 am. Gloves provided.",
    areaSlug: "andheri", validFrom: "2026-12-06", validUntil: "2027-12-31", topic: "community-stories",
  },
  {
    id: "al7", title: "Powai lake track: one gate closed",
    message: "Sample update: the north gate is shut for repairs; use the main gate.",
    areaSlug: "powai", validFrom: "2026-12-02", validUntil: "2027-12-31", topic: "city-disruptions",
  },
];

/* ---------------- Holidays and city days (from design v29) ----------------
   kind "holiday" = public holiday (★), "city" = a big day in the city (✿).
   days = how many days it lasts (most are 1; e.g. Kala Ghoda Arts Festival is 9).
   dateNote: "moon" = moon-based date, may shift by a day;
             "approx" = approximate, varies by a few days; null = fixed. */
export const holidays: Holiday[] = [
  // Public holidays
  { date: "2026-01-26", name: "Republic Day", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-02-15", name: "Maha Shivratri", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-02-19", name: "Shivaji Maharaj Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-03-03", name: "Holi (Dhulivandan)", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-03-19", name: "Gudi Padwa", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-03-21", name: "Eid-ul-Fitr", kind: "holiday", days: 1, dateNote: "moon" },
  { date: "2026-03-26", name: "Ram Navami", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-03-31", name: "Mahavir Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-04-03", name: "Good Friday", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-04-14", name: "Ambedkar Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-05-01", name: "Maharashtra Day", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-05-01", name: "Buddha Purnima", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-05-28", name: "Bakri Id", kind: "holiday", days: 1, dateNote: "moon" },
  { date: "2026-06-26", name: "Muharram", kind: "holiday", days: 1, dateNote: "moon" },
  { date: "2026-08-15", name: "Independence Day", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-08-15", name: "Parsi New Year", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-08-26", name: "Eid-e-Milad", kind: "holiday", days: 1, dateNote: "moon" },
  { date: "2026-09-14", name: "Ganesh Chaturthi", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-10-02", name: "Gandhi Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-10-20", name: "Dussehra", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-11-08", name: "Diwali (Laxmi Pujan)", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-11-10", name: "Diwali Padwa (Balipratipada)", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-11-11", name: "Bhaubeej (state offices)", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-11-24", name: "Guru Nanak Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2026-12-25", name: "Christmas", kind: "holiday", days: 1, dateNote: null },
  { date: "2027-01-26", name: "Republic Day", kind: "holiday", days: 1, dateNote: null },
  { date: "2027-02-19", name: "Shivaji Maharaj Jayanti", kind: "holiday", days: 1, dateNote: null },
  { date: "2027-03-06", name: "Maha Shivratri", kind: "holiday", days: 1, dateNote: null },
  { date: "2027-03-10", name: "Eid-ul-Fitr", kind: "holiday", days: 1, dateNote: "moon" },
  { date: "2027-03-23", name: "Holi (Dhulivandan)", kind: "holiday", days: 1, dateNote: null },
  { date: "2027-03-26", name: "Good Friday", kind: "holiday", days: 1, dateNote: null },

  // City days
  { date: "2026-01-01", name: "New Year's Day, Marine Drive", kind: "city", days: 1, dateNote: null },
  { date: "2026-01-14", name: "Makar Sankranti, patang time", kind: "city", days: 1, dateNote: null },
  { date: "2026-01-18", name: "Tata Mumbai Marathon", kind: "city", days: 1, dateNote: null },
  { date: "2026-01-22", name: "Maghi Ganesh Jayanti, Siddhivinayak", kind: "city", days: 1, dateNote: null },
  { date: "2026-01-31", name: "Kala Ghoda Arts Festival", kind: "city", days: 9, dateNote: null },
  { date: "2026-02-19", name: "Ramzan begins, Mohammed Ali Road nights", kind: "city", days: 1, dateNote: "moon" },
  { date: "2026-03-02", name: "Holika Dahan", kind: "city", days: 1, dateNote: null },
  { date: "2026-03-19", name: "Gudi Padwa Shobha Yatra, Girgaon", kind: "city", days: 1, dateNote: null },
  { date: "2026-04-02", name: "Hanuman Jayanti", kind: "city", days: 1, dateNote: null },
  { date: "2026-04-05", name: "Easter Sunday, Mount Mary", kind: "city", days: 1, dateNote: null },
  { date: "2026-04-19", name: "Akshaya Tritiya, Zaveri Bazaar", kind: "city", days: 1, dateNote: null },
  { date: "2026-05-01", name: "Maharashtra Day parade, Shivaji Park", kind: "city", days: 1, dateNote: null },
  { date: "2026-06-11", name: "Monsoon onset (usual date)", kind: "city", days: 1, dateNote: "approx" },
  { date: "2026-06-21", name: "International Yoga Day", kind: "city", days: 1, dateNote: null },
  { date: "2026-06-29", name: "Vat Purnima", kind: "city", days: 1, dateNote: null },
  { date: "2026-07-16", name: "Rath Yatra", kind: "city", days: 1, dateNote: null },
  { date: "2026-07-25", name: "Ashadhi Ekadashi", kind: "city", days: 1, dateNote: null },
  { date: "2026-07-26", name: "Kargil Vijay Diwas", kind: "city", days: 1, dateNote: null },
  { date: "2026-07-29", name: "Guru Purnima", kind: "city", days: 1, dateNote: null },
  { date: "2026-08-17", name: "Nag Panchami", kind: "city", days: 1, dateNote: null },
  { date: "2026-08-28", name: "Narali Purnima, Koli festival", kind: "city", days: 1, dateNote: null },
  { date: "2026-08-28", name: "Raksha Bandhan", kind: "city", days: 1, dateNote: null },
  { date: "2026-09-04", name: "Janmashtami", kind: "city", days: 1, dateNote: null },
  { date: "2026-09-05", name: "Dahi Handi", kind: "city", days: 1, dateNote: null },
  { date: "2026-09-13", name: "Bandra Fair, Mount Mary", kind: "city", days: 8, dateNote: null },
  { date: "2026-09-25", name: "Ganpati Visarjan, Chowpatty", kind: "city", days: 1, dateNote: null },
  { date: "2026-10-11", name: "Navratri starts, Garba nights", kind: "city", days: 9, dateNote: null },
  { date: "2026-10-25", name: "Sharad Purnima", kind: "city", days: 1, dateNote: null },
  { date: "2026-11-06", name: "Dhanteras", kind: "city", days: 1, dateNote: null },
  { date: "2026-11-15", name: "Chhath Puja, Juhu beach", kind: "city", days: 1, dateNote: null },
  { date: "2026-12-06", name: "Mahaparinirvan Din, Chaityabhoomi", kind: "city", days: 1, dateNote: null },
  { date: "2026-12-24", name: "Christmas Eve midnight mass", kind: "city", days: 1, dateNote: null },
  { date: "2026-12-31", name: "New Year's Eve, Marine Drive", kind: "city", days: 1, dateNote: null },
  { date: "2027-01-01", name: "New Year's Day, Marine Drive", kind: "city", days: 1, dateNote: null },
  { date: "2027-01-14", name: "Makar Sankranti, patang time", kind: "city", days: 1, dateNote: null },
  { date: "2027-01-17", name: "Tata Mumbai Marathon", kind: "city", days: 1, dateNote: null },
  { date: "2027-01-30", name: "Kala Ghoda Arts Festival", kind: "city", days: 9, dateNote: null },
  { date: "2027-02-09", name: "Ramzan begins, Mohammed Ali Road nights", kind: "city", days: 1, dateNote: "moon" },
  { date: "2027-02-11", name: "Vasant Panchami", kind: "city", days: 1, dateNote: null },
  { date: "2027-03-22", name: "Holika Dahan", kind: "city", days: 1, dateNote: null },
  { date: "2027-03-28", name: "Easter Sunday, Mount Mary", kind: "city", days: 1, dateNote: null },
];
