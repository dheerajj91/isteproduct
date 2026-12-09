/*
  Time of day for the homepage map, always in Mumbai time (IST, UTC+5:30;
  India doesn't change its clocks in summer). Same ranges as the design:
    5 am – 4 pm  -> sunrise look (the design's "dawn" and "day")
    4 pm – 7 pm  -> sunset
    7 pm – 5 am  -> night
  The colours for each look are in globals.css ("MAP TIME OF DAY").

  The look is stored on the page's top element as data-map-time="...":
  - MAP_TIME_SCRIPT sets it before the page is first drawn (no flash of the
    wrong time), see layout.tsx;
  - useMapTimeUpdater() (map-theme.ts) keeps it up to date while the page is open.
  This file has no "use client", so the server-side layout can use it too.
*/

export type MapTime = "sunrise" | "sunset" | "night";

/** Which look fits this moment in Mumbai. Keep it self-contained: it is also copied into MAP_TIME_SCRIPT. */
export function mapTimeAt(date: Date): MapTime {
  const hour = new Date(date.getTime() + 330 * 60 * 1000).getUTCHours(); // 330 min = 5 h 30 min ahead of UTC
  if (hour >= 16 && hour < 19) return "sunset";
  if (hour >= 5 && hour < 16) return "sunrise";
  return "night";
}

/** Tiny script that runs before the page is drawn: sets the right look straight away. */
export const MAP_TIME_SCRIPT = `document.documentElement.dataset.mapTime=(${mapTimeAt.toString()})(new Date())`;
