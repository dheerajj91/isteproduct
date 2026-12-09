import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";

import "./admin.css";

// The CMS has its own typefaces and styles (admin.css, all scoped under
// .adm), so it looks nothing like the public site and cannot affect it.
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
  return <div className={`adm ${inter.variable} ${newsreader.variable}`}>{children}</div>;
}
