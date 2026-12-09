"use client";
import { useSyncExternalStore } from "react";

/*
  Time of day for the homepage map (the Auto / Sunrise / Sunset / Night switch).
  Same rules as the design file:
    5 am – 4 pm  -> sunrise look (the design's "dawn" and "day")
    4 pm – 7 pm  -> sunset
    7 pm – 5 am  -> night
  The colours for each look are in globals.css ("MAP TIME OF DAY").
*/

export type MapTime = "sunrise" | "sunset" | "night";
export type MapTimeMode = "auto" | MapTime;
export const MAP_TIME_MODES: MapTimeMode[] = ["auto", "sunrise", "sunset", "night"];

/** Which look fits this moment (uses the visitor's own clock). */
export function mapTimeAt(date: Date): MapTime {
  const h = date.getHours();
  if (h >= 16 && h < 19) return "sunset";
  if (h >= 5 && h < 16) return "sunrise";
  return "night";
}

// Re-check once a minute, like the design (so Auto turns to sunset at 4 pm by itself).
const everyMinute = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
};

/**
 * The look "Auto" should show right now. While the page is being built
 * on the server there's no visitor clock, so it starts as "sunrise"
 * (the design's starting look) and switches once the browser takes over.
 */
export function useAutoMapTime(): MapTime {
  return useSyncExternalStore(everyMinute, () => mapTimeAt(new Date()), () => "sunrise");
}
