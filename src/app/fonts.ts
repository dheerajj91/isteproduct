import { DM_Sans, Kalam, Playfair_Display, Rozha_One } from "next/font/google";

// The 4 fonts from the design. Next.js downloads them at build time and
// serves them from our own site (fast, no calls to Google from the browser).
// Each one is exposed as a CSS variable that globals.css turns into a
// Tailwind class (font-sans, font-display, font-marathi, font-hand).
// Used by the public site's layout (src/app/(public)/layout.tsx) and the
// "page not found" page (src/app/global-not-found.tsx). Not used by the CMS.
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

/** Put on <html>: makes the 4 font variables available to the whole page. */
export const publicFontClasses = `${dmSans.variable} ${playfair.variable} ${rozha.variable} ${kalam.variable}`;
