import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";

import "./admin.css";

/*
  ROOT LAYOUT OF THE CMS (/admin…).
  The CMS is a separate app from the public website: it has its own <html>,
  its own typefaces and styles (admin.css, scoped under .adm), and it loads
  NOTHING from the public site (no header, footer, My Local panel, taxi,
  public fonts or public data). The public site's root layout is
  src/app/(public)/layout.tsx.
  Going between the website and the CMS is a full page load (two root layouts).
*/
const inter = Inter({ subsets: ["latin"], variable: "--adm-font-ui", display: "swap" });
const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--adm-font-serif",
  display: "swap",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: "CMS", template: "%s · CMS" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en">
      <body className="adm-body">
        <div className={`adm ${inter.variable} ${newsreader.variable}`}>{children}</div>
      </body>
    </html>
  );
}
