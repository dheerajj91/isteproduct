"use client";
import { useState } from "react";
import { passport } from "@/content/site";
import { addStamp, getPassport, removeStamp, unlockBadges, usePassport } from "@/lib/browser-data";
import { prefersReducedMotion } from "@/lib/browser-store";
import { confetti } from "@/lib/confetti";
import { badgeText, newlyEarned } from "@/lib/passport";
import { toast } from "@/lib/ui-store";
import { PassportStamp } from "./PassportStamp";
import { usePassportPlaces, useStation, useStations } from "./Stations";

/**
 * "I've been here" (design v16): stamps a place in your passport.
 * Pressed: solid with a ✓, and the station's stamp lands next to it ("thunk").
 * Press again to remove the stamp.
 */
export function StampButton({ placeId, placeName, areaSlug }: { placeId: string; placeName: string; areaSlug: string }) {
  const stamped = usePassport().stamps.includes(placeId);
  const station = useStation(areaSlug);
  const stations = useStations();
  const places = usePassportPlaces();
  const [justStamped, setJustStamped] = useState(false); // play the "thunk" only after a click

  const toggle = () => {
    if (stamped) {
      removeStamp(placeId);
      toast(passport.unstamped(placeName));
    } else {
      addStamp(placeId);
      toast(passport.stamped(placeName));
      setJustStamped(!prefersReducedMotion());
      checkBadges();
    }
  };

  // Did this stamp earn a new badge? Then remember it, say so, and throw confetti.
  const checkBadges = () => {
    const earned = newlyEarned(getPassport(), places, stations.map((s) => s.slug));
    if (!earned.length) return;
    unlockBadges(earned);
    toast(passport.badgeUnlocked(earned.map((id) => badgeText(id, stations.length).name).join(", ")));
    confetti();
  };

  return (
    <div className="mt-auto flex items-center justify-between gap-2.5 pt-2">
      <button
        type="button"
        aria-pressed={stamped}
        aria-label={passport.stampLabel(placeName)}
        onClick={toggle}
        className={`min-h-11 cursor-pointer rounded-lg border-2 px-3.5 text-sm font-bold ${
          stamped ? "border-solid border-indigo bg-indigo text-white before:content-['✓_']" : "border-dashed border-indigo text-indigo"
        }`}
      >
        {passport.stampButton}
      </button>
      {stamped && station && <PassportStamp label={station.shortName} index={station.index} isNew={justStamped} className="w-[72px]" />}
    </div>
  );
}
