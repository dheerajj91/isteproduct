import { passport as text } from "@/content/site";

/*
  PASSPORT RULES (design v16): which badges you've earned, and your streak.
  Only plain calculations here. WHERE the passport is kept (this browser for
  now, a database later) is in src/lib/browser-data.ts: getPassport(),
  addStamp(), removeStamp().
*/

/** What a passport holds. */
export type Passport = {
  stamps: string[]; // ids of places you've been to
  badges: string[]; // ids of badges unlocked (they stay unlocked, even if stamps are removed)
  days: string[]; // days you stamped or saved something: "2026-12-09"
};

/** What the rules need to know about a place. */
export type PassportPlace = { id: string; areaSlug: string; categorySlug: string; openLate: boolean };

export type BadgeId = keyof typeof text.badges;

/** The badges, in the design's order, and how each one is counted. */
export const BADGES: {
  id: BadgeId;
  /** How many you have so far, and how many you need. */
  progress: (stamped: PassportPlace[], areaSlugs: string[]) => { have: number; need: number };
  /** The icon (a 24 x 24 line drawing, from the design). */
  icon: string;
}[] = [
  {
    id: "chai",
    progress: (s) => ({ have: s.filter((p) => p.categorySlug === "cafes").length, need: 3 }),
    icon: "M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M9 3v2M13 3v2",
  },
  {
    id: "bandra",
    progress: (s) => ({ have: s.filter((p) => p.areaSlug === "bandra").length, need: 3 }),
    icon: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8.5v.01",
  },
  {
    id: "owl",
    progress: (s) => ({ have: s.filter((p) => p.openLate).length, need: 2 }),
    icon: "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z",
  },
  {
    id: "line",
    // Every neighbourhood ("station") on the line has at least one stamp
    progress: (s, areas) => ({ have: areas.filter((a) => s.some((p) => p.areaSlug === a)).length, need: areas.length }),
    icon: "M6 4h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM4 11h16M8 21l2-3M16 21l-2-3M8 15v.01M16 15v.01",
  },
  {
    id: "xpl",
    progress: (s) => ({ have: s.length, need: 10 }),
    icon: "M12 3a9 9 0 1 0 .01 0zM15.5 8.5l-2 5-5 2 2-5z",
  },
];

/** The badge's name and rule text, from the content file. */
export function badgeText(id: BadgeId, areaCount: number) {
  const t = text.badges[id];
  return { name: t.name, rule: typeof t.rule === "function" ? t.rule(areaCount) : t.rule };
}

/** The stamped places that still exist in the data. */
export const stampedPlaces = (p: Passport, places: PassportPlace[]) =>
  p.stamps.map((id) => places.find((pl) => pl.id === id)).filter((pl): pl is PassportPlace => Boolean(pl));

/** Has this neighbourhood got at least one stamp? */
export const isAreaStamped = (stamped: PassportPlace[], areaSlug: string) => stamped.some((p) => p.areaSlug === areaSlug);

/** Each badge with its progress. Unlocked = earned now, or earned before. */
export function badgeStatus(p: Passport, places: PassportPlace[], areaSlugs: string[]) {
  const stamped = stampedPlaces(p, places);
  return BADGES.map((b) => {
    const { have, need } = b.progress(stamped, areaSlugs);
    return { ...b, have: Math.min(have, need), need, unlocked: p.badges.includes(b.id) || have >= need };
  });
}

/** Badges earned by the current stamps that aren't marked as unlocked yet. */
export const newlyEarned = (p: Passport, places: PassportPlace[], areaSlugs: string[]) =>
  badgeStatus(p, places, areaSlugs).filter((b) => b.unlocked && !p.badges.includes(b.id)).map((b) => b.id);

/** A day as "2026-12-09", on this device's own calendar. */
export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days in a row with a stamp or save, ending today (or yesterday, if nothing yet today). */
export function streak(days: string[], today = new Date()) {
  const set = new Set(days);
  const d = new Date(today);
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
