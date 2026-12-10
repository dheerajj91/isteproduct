/*
  "Get directions": turns a place's or event's `googleMapsUrl` into a link
  we're happy to show, or null to hide the button. The same check is used by
  the admin API before a link is saved (isGoogleMapsUrl).

  Only accepted when the link:
    (a) is a proper web address,
    (b) uses https, and
    (c) points to Google Maps.
  Anything else (empty, "javascript:…", http, other websites, look-alikes
  such as google.com.example.com) gives null, so no broken or unsafe button.
*/

/** Google Maps addresses we accept: [host, the path must start with this]. */
const GOOGLE_MAPS: [host: string, path: string][] = [
  ["google.com", "/maps"],
  ["www.google.com", "/maps"],
  ["google.co.in", "/maps"],
  ["www.google.co.in", "/maps"],
  ["maps.google.com", "/"],
  ["maps.app.goo.gl", "/"],
  ["goo.gl", "/maps"],
];

export function getDirectionsUrl(item: { googleMapsUrl: string | null }): string | null {
  const text = item.googleMapsUrl?.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null; // not a proper web address
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  // "/maps" must be the whole first part of the path: "/maps" or "/maps/…", not "/mapsfake"
  const pathOk = (start: string) => start === "/" || url.pathname === start || url.pathname.startsWith(`${start}/`);
  return GOOGLE_MAPS.some(([h, start]) => host === h && pathOk(start)) ? url.href : null;
}

/** True when the text is a Google Maps link we accept (used to validate admin input). */
export const isGoogleMapsUrl = (text: string) => getDirectionsUrl({ googleMapsUrl: text }) !== null;
