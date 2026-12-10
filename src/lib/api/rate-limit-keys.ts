// Who is a request from, for rate limiting? And which counter does it use?
//
// This file has no "server-only" import and no "@/" imports on purpose, so the
// API tests can import it directly (Node runs TypeScript files natively).
//
// --- Client IP: which proxy do we trust? -----------------------------------
// Headers such as X-Forwarded-For can be typed in by anyone. They only tell
// the truth when a proxy we control wrote them. Set TRUSTED_PROXY to match
// how the site is hosted (see docs/api.md, "Rate limiting"):
//
//   (unset) or "none"  No trusted proxy (local development, or a Node server
//                      that faces the internet directly). Forwarding headers
//                      are IGNORED, and every request shares one counter,
//                      "untrusted". Safe, but strict: one busy visitor uses
//                      up the limit for everybody.
//   "vercel"           Hosted on Vercel. Vercel's edge replaces X-Real-IP /
//                      X-Forwarded-For with the address it saw, so a visitor
//                      cannot fake them.
//   "1" ... "9"        That many reverse proxies of your own (e.g. nginx with
//                      $proxy_add_x_forwarded_for), each APPENDING the address
//                      it received the request from. The address added by the
//                      outermost proxy, N places from the right, is used.
//                      Everything further left was sent by the visitor and is
//                      ignored.
//
// IPv6 visitors are grouped by /64 network: one home connection usually owns a
// whole /64, so counting single addresses would let one visitor use millions.

import { createHash } from "node:crypto";
import { isIP } from "node:net";

export type TrustedProxy = { kind: "none" } | { kind: "vercel" } | { kind: "hops"; hops: number };

/** The counter shared by every request when no trusted proxy tells us the client. */
export const UNTRUSTED_CLIENT = "untrusted";

/** Reads TRUSTED_PROXY. Unknown values fall back to "none" (the strict, safe choice). */
export function parseTrustedProxy(value: string | undefined): { proxy: TrustedProxy; error?: string } {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "" || v === "none") return { proxy: { kind: "none" } };
  if (v === "vercel") return { proxy: { kind: "vercel" } };
  if (/^[1-9]$/.test(v)) return { proxy: { kind: "hops", hops: Number(v) } };
  return {
    proxy: { kind: "none" },
    error: `TRUSTED_PROXY must be "none", "vercel" or a number of proxies from 1 to 9, not "${value}". Using "none".`,
  };
}

/** The client this request comes from: a normalised IP, an IPv6 /64, or "untrusted". */
export function clientIdFromHeaders(headers: Headers, proxy: TrustedProxy): string {
  let candidate: string | undefined;

  if (proxy.kind === "vercel") {
    candidate = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0];
  } else if (proxy.kind === "hops") {
    const chain = (headers.get("x-forwarded-for") ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    // Fewer entries than proxies means the request skipped a proxy: trust nothing.
    if (chain.length >= proxy.hops) candidate = chain[chain.length - proxy.hops];
  }

  return normaliseIp(candidate) ?? UNTRUSTED_CLIENT;
}

/** A valid IP as a counter id, or null. IPv4-mapped IPv6 becomes IPv4; IPv6 becomes its /64. */
export function normaliseIp(raw: string | undefined | null): string | null {
  if (!raw) return null;
  let ip = raw.trim();
  if (ip.startsWith("[") && ip.includes("]")) ip = ip.slice(1, ip.indexOf("]")); // "[::1]:443"
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) ip = mapped[1]!;

  const version = isIP(ip);
  if (version === 4) return ip;
  if (version === 6) return ipv6Prefix64(ip);
  return null;
}

/** "2001:db8:1:2:aaaa::1" -> "2001:db8:1:2::/64". Input must already be valid IPv6. */
function ipv6Prefix64(ip: string): string {
  let address = ip.toLowerCase();
  const zone = address.indexOf("%");
  if (zone >= 0) address = address.slice(0, zone);

  // An embedded IPv4 tail ("64:ff9b::1.2.3.4") becomes two hex groups.
  const lastColon = address.lastIndexOf(":");
  const tail = address.slice(lastColon + 1);
  if (tail.includes(".")) {
    const [a, b, c, d] = tail.split(".").map(Number) as [number, number, number, number];
    address = `${address.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }

  const [head, rest] = address.split("::");
  const left = head ? head.split(":") : [];
  const right = rest ? rest.split(":") : [];
  const groups =
    rest === undefined ? left : [...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right];
  return `${groups
    .slice(0, 4)
    .map((g) => parseInt(g, 16).toString(16))
    .join(":")}::/64`;
}

// --- Counter keys ------------------------------------------------------------
// One place builds every key, so the API and the tests always agree.

/** Sign-in attempts from one client. */
export const loginClientKey = (clientId: string) => `login:ip:${clientId}`;

/** Sign-in attempts for one account, from anywhere. The email is hashed, never stored. */
export const loginAccountKey = (email: string) =>
  `login:acct:${createHash("sha256").update(email.trim().toLowerCase()).digest("hex")}`;

/** Enquiries from one client. */
export const enquiryClientKey = (clientId: string) => `enquiry:ip:${clientId}`;
