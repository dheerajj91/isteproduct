/*
  Date helpers for the Calendar page (design v29).

  Days are whole-day NUMBERS (days since 1 Jan 1970), the same scale as
  dayOf() in events.ts. Numbers can't be shifted by the visitor's time zone,
  so a day is always the same Mumbai day for everyone.
*/
import { useSyncExternalStore } from "react";
import { dayOf } from "@/lib/events";
import type { EventItem, Holiday } from "@/lib/types";

const DAY_MS = 864e5;
const MUMBAI_OFFSET_MS = 5.5 * 3600e3; // Mumbai is UTC+5:30 all year (no daylight saving)

/** Today's date in Mumbai, as a day number. */
export const mumbaiToday = (now = Date.now()) => Math.floor((now + MUMBAI_OFFSET_MS) / DAY_MS);

/** The current minute in Mumbai (minutes since 1970, Mumbai clock). day * 1440 + hours * 60 + minutes. */
export const mumbaiMinute = (now = Date.now()) => Math.floor((now + MUMBAI_OFFSET_MS) / 60e3);

/** When an event starts, on the same minute scale as mumbaiMinute(). */
export function eventMinute(e: EventItem) {
  const [h, m] = e.time.split(":").map(Number);
  return dayOf(e.eventDate) * 1440 + h * 60 + m;
}

/** The day number of a year, month (0 = January) and day of the month. */
export const dayFrom = (year: number, month: number, date: number) => Math.floor(Date.UTC(year, month, date) / DAY_MS);

/** Year, month (0 = January), day of the month and weekday (0 = Sunday) of a day number. */
export function partsOf(day: number) {
  const d = new Date(day * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), date: d.getUTCDate(), weekday: d.getUTCDay() };
}

/** Is it a Saturday or Sunday? */
export const isWeekend = (day: number) => partsOf(day).weekday % 6 === 0;

/** A day in words: "Saturday, 26 December" (long), "Sat, 26 Dec" (short), "Sat 26" (weekday), "December" (month). */
export function formatDay(day: number, style: "long" | "short" | "weekday" | "month" = "long") {
  const options: Intl.DateTimeFormatOptions = {
    long: { weekday: "long", day: "numeric", month: "long" } as const,
    short: { weekday: "short", day: "numeric", month: "short" } as const,
    weekday: { weekday: "short", day: "numeric" } as const,
    month: { month: "long" } as const,
  }[style];
  return new Date(day * DAY_MS).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });
}

/** Number of days in a month (month: 0 = January). */
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/** Move a month forwards/backwards: addMonths(2026, 11, 1) -> { year: 2027, month: 0 }. */
export function addMonths(year: number, month: number, by: number) {
  const m = year * 12 + month + by;
  return { year: Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
}

/** Every day a holiday or city day falls on (multi-day ones on each of their days). */
export function holidaysByDay(holidays: Holiday[]) {
  const map = new Map<number, Holiday[]>();
  for (const h of holidays) {
    for (let i = 0; i < h.days; i++) {
      const day = dayOf(h.date) + i;
      map.set(day, [...(map.get(day) ?? []), h]);
    }
  }
  return map;
}

/** Events grouped by their day, each day's list in time order. */
export function eventsByDay(events: EventItem[]) {
  const map = new Map<number, EventItem[]>();
  for (const e of [...events].sort((a, b) => a.time.localeCompare(b.time))) {
    const day = dayOf(e.eventDate);
    map.set(day, [...(map.get(day) ?? []), e]);
  }
  return map;
}

/* ---------- "Today" that follows Mumbai's midnight ---------- */

// Tell listeners when Mumbai's date may have changed: just after midnight,
// and when the visitor comes back to the tab (timers sleep in background tabs).
function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    const nextMidnight = (mumbaiToday() + 1) * DAY_MS - MUMBAI_OFFSET_MS;
    timer = setTimeout(() => {
      onChange();
      schedule();
    }, nextMidnight - Date.now() + 1000);
  };
  const onVisible = () => !document.hidden && onChange();
  schedule();
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

/** The current minute in Mumbai (see mumbaiMinute); today is that divided by 1440.
    Read again whenever the page redraws, and at least at Mumbai's midnight.
    null on the server and during hydration, because the page is built ahead of time. */
export function useMumbaiMinute(): number | null {
  return useSyncExternalStore(subscribe, () => mumbaiMinute(), () => null);
}

/* ---------- Long weekends ---------- */

/** A run of days off: first day, last day and how many days. */
export type LongWeekend = { from: number; to: number; days: number };

/** A day off = Saturday, Sunday or a public holiday (city days don't count). */
const isDayOff = (day: number, holidays: Map<number, Holiday[]>) =>
  isWeekend(day) || (holidays.get(day) ?? []).some((h) => h.kind === "holiday");

/** The long weekend this day is part of (3 or more days off in a row), or null. Like design v29. */
export function longWeekendOf(day: number, holidays: Map<number, Holiday[]>): LongWeekend | null {
  if (!isDayOff(day, holidays)) return null;
  let from = day;
  let to = day;
  while (day - from < 14 && isDayOff(from - 1, holidays)) from--;
  while (to - day < 14 && isDayOff(to + 1, holidays)) to++;
  const days = to - from + 1;
  return days >= 3 ? { from, to, days } : null;
}
