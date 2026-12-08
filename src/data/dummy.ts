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
  Neighbourhood,
  NewsItem,
  Place,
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
   Three top-level categories, each with child categories.
   To add a new category, add one line here: no page changes needed. */
const top = (id: string, name: string, contentType: Category["contentType"]): Category => ({
  id,
  name,
  slug: id,
  parentId: null,
  contentType,
});
const child = (parentId: string, name: string, slug: string, contentType: Category["contentType"]): Category => ({
  id: `${parentId}/${slug}`,
  name,
  slug,
  parentId,
  contentType,
});

export const categories: Category[] = [
  top("places", "Places", "place"),
  child("places", "Cafes", "cafes", "place"),
  child("places", "Restaurants", "restaurants", "place"),
  child("places", "Gaming spaces", "gaming-spaces", "place"),
  child("places", "Pet-friendly places", "pet-friendly", "place"),
  child("places", "Date spots", "date-spots", "place"),
  child("places", "Study spaces", "study-spaces", "place"),
  child("places", "Hidden gems", "hidden-gems", "place"),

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
    bookingUrl: "https://example.com/book/jazz-night", expiresAt: "2026-12-11",
  },
  {
    id: "ev2", type: "event", status: "published",
    title: "Sea-Wall Sunset Sessions", slug: "sea-wall-sunset-sessions",
    description: "Acoustic sets as the sun drops into the sea.",
    body: "Sample event.",
    areaSlug: "bandra", categorySlug: "concerts",
    image: null, publishedAt: "2026-12-02",
    eventDate: "2026-12-12", time: "18:30", venue: "Bandstand Amphitheatre",
    bookingUrl: "https://example.com/book/sunset-sessions", expiresAt: "2026-12-13",
  },
  {
    id: "ev3", type: "event", status: "published",
    title: "Warli Painting for Beginners", slug: "warli-painting-for-beginners",
    description: "Learn the basics of Warli art in two hours.",
    body: "Sample event.",
    areaSlug: "fort-kala-ghoda", categorySlug: "workshops",
    image: null, publishedAt: "2026-12-02",
    eventDate: "2026-12-13", time: "11:00", venue: "Kala Ghoda Studio",
    bookingUrl: "https://example.com/book/warli", expiresAt: "2026-12-14",
  },
  {
    id: "ev4", type: "event", status: "published",
    title: "Art Deco Through the Lens", slug: "art-deco-through-the-lens",
    description: "A photo exhibition of Mumbai's Art Deco facades.",
    body: "Sample event.",
    areaSlug: "colaba", categorySlug: "exhibitions",
    image: null, publishedAt: "2026-12-03",
    eventDate: "2026-12-15", time: "10:00", venue: "Causeway Gallery",
    bookingUrl: null, expiresAt: "2026-12-22",
  },
  {
    id: "ev5", type: "event", status: "published",
    title: "Local Train Hack 24", slug: "local-train-hack-24",
    description: "24 hours to build something for Mumbai commuters.",
    body: "Sample event.",
    areaSlug: "powai", categorySlug: "hackathons",
    image: null, publishedAt: "2026-12-03",
    eventDate: "2026-12-17", time: "09:00", venue: "Lakeside Innovation Hub",
    bookingUrl: "https://example.com/book/train-hack", expiresAt: "2026-12-18",
  },
  {
    id: "ev6", type: "event", status: "published",
    title: "Last Local Laughs", slug: "last-local-laughs",
    description: "Stand-up night about missing the last train.",
    body: "Sample event.",
    areaSlug: "juhu", categorySlug: "stand-up",
    image: null, publishedAt: "2026-12-04",
    eventDate: "2026-12-19", time: "21:00", venue: "Juhu Beach Cafe Stage",
    bookingUrl: "https://example.com/book/last-local-laughs", expiresAt: "2026-12-20",
  },
  {
    id: "ev7", type: "event", status: "published",
    title: "Flower Market Photo Walk", slug: "flower-market-photo-walk",
    description: "Early-morning photo walk through the marigold stalls.",
    body: "Sample event.",
    areaSlug: "dadar", categorySlug: "community-meetups",
    image: null, publishedAt: "2026-12-04",
    eventDate: "2026-12-20", time: "06:30", venue: "Dadar flower market gate",
    bookingUrl: null, expiresAt: "2026-12-21",
  },
  {
    id: "ev8", type: "event", status: "published",
    title: "Beat the Heat College Fest", slug: "beat-the-heat-college-fest",
    description: "Inter-college music, dance and food stalls.",
    body: "Sample event.",
    areaSlug: "andheri", categorySlug: "college-events",
    image: null, publishedAt: "2026-12-05",
    eventDate: "2027-01-09", time: "16:00", venue: "Andheri Sports Complex",
    bookingUrl: "https://example.com/book/college-fest", expiresAt: "2027-01-10",
  },
];

/* ---------------- Places (8 items, one per neighbourhood) ---------------- */
export const places: Place[] = [
  {
    id: "pl1", type: "place", status: "published",
    title: "Irani Bun Maska Club", slug: "irani-bun-maska-club",
    description: "Bun maska and keema under slow ceiling fans.",
    body: "Sample place.",
    areaSlug: "colaba", categorySlug: "restaurants",
    image: null, publishedAt: "2026-12-01", priceRange: "Under ₹200",
  },
  {
    id: "pl2", type: "place", status: "published",
    title: "The Inkwell Reading Room", slug: "inkwell-reading-room",
    description: "Silent shelves and sunlit tables.",
    body: "Sample place.",
    areaSlug: "fort-kala-ghoda", categorySlug: "study-spaces",
    image: null, publishedAt: "2026-12-01", priceRange: "₹200-500",
  },
  {
    id: "pl3", type: "place", status: "published",
    title: "Alley Pao Bakery", slug: "alley-pao-bakery",
    description: "Warm pao behind a church wall.",
    body: "Sample place.",
    areaSlug: "bandra", categorySlug: "hidden-gems",
    image: null, publishedAt: "2026-12-02", priceRange: "Under ₹200",
  },
  {
    id: "pl4", type: "place", status: "published",
    title: "Sand & Kulfi Cart", slug: "sand-and-kulfi-cart",
    description: "Beach walk, shared kulfi, no reservations.",
    body: "Sample place.",
    areaSlug: "juhu", categorySlug: "date-spots",
    image: null, publishedAt: "2026-12-02", priceRange: "Under ₹200",
  },
  {
    id: "pl5", type: "place", status: "published",
    title: "Respawn Retro Arcade", slug: "respawn-retro-arcade",
    description: "Retro cabinets and weekend LAN nights.",
    body: "Sample place.",
    areaSlug: "andheri", categorySlug: "gaming-spaces",
    image: null, publishedAt: "2026-12-03", priceRange: "₹200-500",
  },
  {
    id: "pl6", type: "place", status: "published",
    title: "Marigold Chai Stop", slug: "marigold-chai-stop",
    description: "5am chai beside the flower market.",
    body: "Sample place.",
    areaSlug: "dadar", categorySlug: "cafes",
    image: null, publishedAt: "2026-12-03", priceRange: "Under ₹200",
  },
  {
    id: "pl7", type: "place", status: "published",
    title: "Mill Chimney Coffee", slug: "mill-chimney-coffee",
    description: "Filter coffee inside an old mill.",
    body: "Sample place.",
    areaSlug: "lower-parel", categorySlug: "cafes",
    image: null, publishedAt: "2026-12-04", priceRange: "₹200-500",
  },
  {
    id: "pl8", type: "place", status: "published",
    title: "Paws by the Lake", slug: "paws-by-the-lake",
    description: "Water bowls, lake breeze, very good boys.",
    body: "Sample place.",
    areaSlug: "powai", categorySlug: "pet-friendly",
    image: null, publishedAt: "2026-12-04", priceRange: "₹200-500",
  },
];

/* ---------------- City alerts ---------------- */
export const alerts: Alert[] = [
  {
    id: "al1", title: "Western Line delay",
    message: "Western Line: 8 min delay at Dadar, signal check. Normal service expected by 6:40 pm.",
    areaSlug: "dadar", validFrom: "2026-12-01", validUntil: "2027-12-31",
  },
  {
    id: "al2", title: "Rain",
    message: "Light rain likely in the western suburbs this evening. Carry a chhatri.",
    areaSlug: null, validFrom: "2026-12-01", validUntil: "2027-12-31",
  },
  {
    id: "al3", title: "Road closure",
    message: "Marine Drive: Sunday morning walk, road closed to cars until 10 am.",
    areaSlug: null, validFrom: "2026-12-01", validUntil: "2027-12-31",
  },
];
