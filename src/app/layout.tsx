import type { Metadata } from "next";
import { DM_Sans, Kalam, Playfair_Display, Rozha_One } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { DoodleDefs } from "@/components/ui/Doodle";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${playfair.variable} ${rozha.variable} ${kalam.variable} antialiased`}
    >
      <body className="flex min-h-screen flex-col">
        <DoodleDefs />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
