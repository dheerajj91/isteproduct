import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { DoodleDefs } from "@/components/ui/Doodle";
import { publicFontClasses } from "./fonts";
import NotFound from "./(public)/not-found";
import "./globals.css";

/*
  PAGE NOT FOUND for addresses that match no page at all (e.g. /no-such-page).
  The site has two root layouts (public site and CMS), so Next.js shows this
  page on its own, without any layout (enabled by experimental.globalNotFound
  in next.config.ts). It therefore brings its own <html>, styles and fonts.
  It shows the same message as the public "not found" page, plus the footer
  (links back into the site). Missing items inside a section, e.g.
  /places/unknown, still use src/app/(public)/not-found.tsx inside the
  normal public layout.
*/

export const metadata: Metadata = { title: "Page not found · Mumbai Local – मुंबई" };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${publicFontClasses} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <DoodleDefs />
        <main id="main" className="flex-1">
          <NotFound />
        </main>
        <Footer />
      </body>
    </html>
  );
}
