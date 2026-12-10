import { DM_Sans, Kalam, Playfair_Display, Rozha_One } from "next/font/google";

/*
 * Self-hosted by next/font (no requests to Google from the browser).
 * Each font exposes a CSS variable that src/styles/tokens.css maps to a
 * role (--font-body, --font-heading, --font-devanagari, --font-handwritten).
 */

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const rozha = Rozha_One({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--font-rozha",
  display: "swap",
});

const kalam = Kalam({
  weight: "700",
  subsets: ["latin"],
  variable: "--font-kalam",
  display: "swap",
});

export const fontVariables = [dmSans, playfair, rozha, kalam]
  .map((font) => font.variable)
  .join(" ");
