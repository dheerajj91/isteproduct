/*
  Date rules for events (same as the design's Date dropdown).
  `today` is a day number from dayNumber() in browser-store.ts.
*/
import type { EventItem } from "@/lib/types";

/** "2026-12-12" -> whole-day number (same scale as dayNumber()). */
export function dayOf(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 864e5);
}

/** Past its expiry date? (PRD: expired events are hidden.) */
export const isExpired = (e: EventItem, today: number) => dayOf(e.expiresAt) < today;

/** How many days from today until the event (0 = today). */
const daysAway = (e: EventItem, today: number) => dayOf(e.eventDate) - today;
const weekday = (e: EventItem) => new Date(dayOf(e.eventDate) * 864e5).getUTCDay(); // 0 = Sunday, 6 = Saturday

/** The design's date filters, in dropdown order. */
export const DATE_FILTERS = {
  any: () => true,
  wk: (e: EventItem, today: number) => [0, 6].includes(weekday(e)) && daysAway(e, today) <= 6,
  w7: (e: EventItem, today: number) => daysAway(e, today) <= 7,
  m30: (e: EventItem, today: number) => daysAway(e, today) <= 30,
} as const;
export type DateFilter = keyof typeof DATE_FILTERS;
