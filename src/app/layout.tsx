import type { Metadata, Viewport } from "next";
import { DoodleSprite } from "@/components/icons/Doodle";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PhaseSync } from "@/components/layout/PhaseSync";
import { fontVariables } from "@/lib/fonts";
import { PHASE_SCRIPT } from "@/lib/phase";
import { SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: SITE.title,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: PHASE_SCRIPT sets data-phase on <html> before React hydrates
    <html lang="en" className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PHASE_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-100 rounded-lg bg-surface-raised px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <DoodleSprite />
        <PhaseSync />
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
