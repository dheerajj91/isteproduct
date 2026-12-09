"use client";
import { useState, type CSSProperties } from "react";
import { myLocal } from "@/content/site";
import { toggleSavedPlace, useSavedPlaceIds } from "@/lib/browser-data";
import { prefersReducedMotion } from "@/lib/browser-store";
import { toast } from "@/lib/ui-store";

// 7 sparks in a circle, flying 28px out (like the design's burst()).
const SPARKS = Array.from({ length: 7 }, (_, i) => {
  const angle = (i / 7) * 2 * Math.PI;
  return { "--x": `${(Math.cos(angle) * 28).toFixed(1)}px`, "--y": `${(Math.sin(angle) * 28).toFixed(1)}px` } as CSSProperties;
});

/** The round heart button from the design: saves a place to My Local.
    Saving makes the heart pop and gold sparks fly out (skipped with "reduce motion"). */
export function SaveButton({ placeId, placeName, className = "" }: { placeId: string; placeName: string; className?: string }) {
  const saved = useSavedPlaceIds().includes(placeId);
  // Goes up by one each time you save; a new number replays the animation.
  const [pops, setPops] = useState(0);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${placeName} to My Local`}
      onClick={() => {
        const nowSaved = toggleSavedPlace(placeId);
        toast(nowSaved ? myLocal.saved : myLocal.removed);
        if (nowSaved && !prefersReducedMotion()) setPops((n) => n + 1);
      }}
      className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-transform active:scale-90 ${
        saved ? "border-verm-dark bg-verm-dark text-white" : "border-line bg-paper text-verm-dark"
      } ${className.includes("absolute") ? "" : "relative"} ${className}`}
    >
      <svg
        key={`heart-${pops}`}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`h-[22px] w-[22px] stroke-current stroke-[2.2] ${saved ? "fill-current" : "fill-none"} ${pops > 0 ? "animate-heart-pop" : ""}`}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />
      </svg>
      {pops > 0 && (
        <span key={`sparks-${pops}`} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {SPARKS.map((style, i) => (
            <i key={i} style={style} className="absolute top-1/2 left-1/2 -m-[3.5px] h-[7px] w-[7px] animate-spark rounded-full bg-gold" />
          ))}
        </span>
      )}
    </button>
  );
}
