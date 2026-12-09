"use client";
import { useEffect } from "react";
import { mapTimeAt } from "@/lib/map-time";

/*
  Keeps the homepage map's time of day up to date while the page is open:
  re-checks Mumbai time once a minute, like the design, so the map turns to
  sunset at 4 pm by itself. (The first look is set before the page is drawn,
  by MAP_TIME_SCRIPT in layout.tsx; the rules are in map-time.ts.)
  The colours fade over 1.2 s (globals.css); with "reduce motion" on they
  change at once.
*/
export function useMapTimeUpdater() {
  useEffect(() => {
    const update = () => {
      const now = mapTimeAt(new Date());
      if (document.documentElement.dataset.mapTime !== now) document.documentElement.dataset.mapTime = now;
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);
}
