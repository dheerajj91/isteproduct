import type { NextConfig } from "next";

// Security headers (audit P2-2).
// - Everywhere: nosniff, and a Referrer-Policy that sends other sites only our
//   origin, never full URLs (admin URLs, search queries).
// - /admin pages: may not be shown inside a frame on any site (clickjacking).
//   frame-ancestors is the modern control; X-Frame-Options covers old browsers.
//   The public site keeps working in frames, so embeds are not broken.
// - HSTS only in production. Browsers ignore it on plain HTTP; no
//   includeSubDomains/preload, so other subdomains of the domain are untouched.
const isProduction = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ...(isProduction ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

const noFraming = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
];

// Images uploaded in the CMS live in Supabase Storage (public "media" bucket).
// Only that one folder of our own Supabase project may be optimised by
// next/image; every other remote image is refused.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const mediaPattern = supabaseUrl ? [new URL("/storage/v1/object/public/media/**", supabaseUrl)] : [];

const nextConfig: NextConfig = {
  /* config options here */
  images: { remotePatterns: mediaPattern },
  experimental: {
    agentFeedback: true,
    // The site has two root layouts (public site + CMS), so "page not found"
    // for unknown addresses comes from src/app/global-not-found.tsx.
    globalNotFound: true,
  },
  cacheComponents: true,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin", headers: noFraming },
      { source: "/admin/:path*", headers: noFraming },
    ];
  },
  partialPrefetching: true,
  // Hide the idle Next.js "N" badge in development: on phones it sat on top of
  // the bottom tab bar's Home tab. Error messages still show when something breaks.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
