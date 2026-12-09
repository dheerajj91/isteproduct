import type { Metadata, Viewport } from "next";
import { DM_Sans, Kalam, Playfair_Display, Rozha_One } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { TaxiTransition } from "@/components/layout/TaxiTransition";
import { MyLocalPanel, type SavablePlace } from "@/components/mylocal/MyLocalPanel";
import { StationsProvider } from "@/components/passport/Stations";
import { DoodleDefs } from "@/components/ui/Doodle";
import { Toaster } from "@/components/ui/Toaster";
import { skipLink } from "@/content/site";
import { getNeighbourhoods, getPlaces } from "@/lib/data";
import { MAP_TIME_SCRIPT } from "@/lib/map-time";
import "./globals.css";

// The 4 fonts from the design. Next.js downloads them at build time and
// serves them from our own site (fast, no calls to Google from the browser).
// Each one is exposed as a CSS variable that globals.css turns into a
// Tailwind class (font-sans, font-display, font-marathi, font-hand).
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["700", "800"],
});
const rozha = Rozha_One({
  variable: "--font-rozha",
  subsets: ["latin", "devanagari"],
  weight: "400",
});
const kalam = Kalam({
  variable: "--font-kalam",
  subsets: ["latin", "devanagari"],
  weight: "700",
});

export const metadata: Metadata = {
  title: "Mumbai Local – मुंबई",
  description: "Mumbai Local by Gen Z Bombay. Your city. Your next stop.",
};

// Like the design: use the whole phone screen; the bottom tab bar adds
// extra padding for the iPhone home bar (env(safe-area-inset-bottom)).
export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The My Local panel (on every page) needs place names to list saved places.
  const [places, neighbourhoods] = await Promise.all([getPlaces(), getNeighbourhoods()]);
  const savable: SavablePlace[] = places.map((p) => {
    const area = neighbourhoods.find((n) => n.slug === p.areaSlug);
    return {
      id: p.id, title: p.title, areaSlug: p.areaSlug, areaName: area?.name ?? p.areaSlug, mapY: area?.mapPosition.y ?? 0,
      categorySlug: p.categorySlug, openLate: p.openLateNote !== null, // for the passport badges
    };
  });

  return (
    // suppressHydrationWarning: the script below adds data-map-time to <html> before React starts
    <html
      suppressHydrationWarning
      lang="en"
      className={`${dmSans.variable} ${playfair.variable} ${rozha.variable} ${kalam.variable} antialiased`}
    >
      {/* On phones, 92px of space at the bottom so the tab bar never covers the footer (as in the design) */}
      <body className="flex min-h-screen flex-col max-desk:pb-[92px]">
        {/* Sets the homepage map's time of day (Mumbai time) before anything is drawn, so it never flashes the wrong look */}
        <script dangerouslySetInnerHTML={{ __html: MAP_TIME_SCRIPT }} />
        {/* Hidden until the first Tab press: jumps past the header to the page content */}
        <a href="#main" data-no-taxi className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-paper focus:px-4 focus:py-2 focus:font-bold focus:text-indigo">
          {skipLink}
        </a>
        <DoodleDefs />
        {/* The stations (map order) and places for the passport stamps and badges, on every page */}
        <StationsProvider stations={neighbourhoods.map((n) => ({ slug: n.slug, shortName: n.shortName }))} places={savable}>
          <Navbar />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <Footer />
          <MyLocalPanel places={savable} />
          <Toaster />
          <TaxiTransition />
        </StationsProvider>
      </body>
    </html>
  );
}
