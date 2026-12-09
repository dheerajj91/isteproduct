"use client";
import type { ReactNode } from "react";
import { myLocal } from "@/content/site";
import { useSavedPlaceIds } from "@/lib/browser-data";
import { openMyLocal } from "@/lib/ui-store";

/** "Save 3 places and get a Saturday route (n/3)" — updates as you save. */
export function PlanCardText() {
  const n = useSavedPlaceIds().length;
  return <>{n >= 3 ? myLocal.plan.cardReady(n) : myLocal.plan.cardTodo(n)}</>;
}

/** Any button that opens the My Local panel. */
export function OpenMyLocalButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={openMyLocal} aria-haspopup="dialog" className={className}>
      {children}
    </button>
  );
}

/** The navbar's "My Local ❤ 0" button, with the live counter. */
export function MyLocalNavButton({ label }: { label: string }) {
  const n = useSavedPlaceIds().length;
  return (
    <button
      type="button"
      onClick={openMyLocal}
      aria-haspopup="dialog"
      aria-label={`${label}, ${n} saved`}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-2 border-indigo px-3 text-[15px] font-bold text-indigo transition-colors duration-(--motion-hover) hover:bg-paper"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-2">
        <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" strokeLinejoin="round" />
      </svg>
      <span className="hidden sm:inline">{label}</span>
      <span aria-hidden="true" className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-gold px-1.5 text-xs text-ink">
        {n}
      </span>
    </button>
  );
}
