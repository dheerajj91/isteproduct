"use client";
import { myLocal } from "@/content/site";
import { toggleSavedPlace, useSavedPlaceIds } from "@/lib/browser-data";
import { toast } from "@/lib/ui-store";

/** The round heart button from the design: saves a place to My Local. */
export function SaveButton({ placeId, placeName, className = "" }: { placeId: string; placeName: string; className?: string }) {
  const saved = useSavedPlaceIds().includes(placeId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${placeName} to My Local`}
      onClick={() => toast(toggleSavedPlace(placeId) ? myLocal.saved : myLocal.removed)}
      className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-transform active:scale-90 ${
        saved ? "border-verm-dark bg-verm-dark text-white" : "border-line bg-paper text-verm-dark"
      } ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`h-[22px] w-[22px] stroke-current stroke-[2.2] ${saved ? "fill-current" : "fill-none"}`} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />
      </svg>
    </button>
  );
}
