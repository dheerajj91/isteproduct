"use client";
import { eventsPage as t } from "@/content/site";
import { toggleGoing, useGoingIds } from "@/lib/browser-data";
import { downloadCalendarFile } from "@/lib/calendar";
import type { EventItem } from "@/lib/types";
import { toast } from "@/lib/ui-store";

const button =
  "min-h-11 cursor-pointer rounded-lg border-2 border-indigo px-3.5 text-sm font-bold text-indigo";

/** The design's row of event buttons: Going (+ count) and Add to calendar. */
export function EventActions({ event, areaName }: { event: EventItem; areaName: string }) {
  const going = useGoingIds().includes(event.id);
  return (
    <div className="mt-auto flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        aria-pressed={going}
        aria-label={`${t.going}: ${event.title}`}
        onClick={() => toast(toggleGoing(event.id) ? t.youreGoing(event.title) : t.notGoing)}
        className={`${button} ${going ? "bg-indigo text-white before:content-['✓_']" : ""}`}
      >
        {t.going}
      </button>
      <span className="text-sm text-grey">{t.goingCount(event.goingCount + (going ? 1 : 0))}</span>
      <button
        type="button"
        aria-label={`${t.addToCalendar}: ${event.title}`}
        onClick={() => {
          downloadCalendarFile(event, areaName);
          toast(t.calendarDownloaded);
        }}
        className={button}
      >
        {t.addToCalendar}
      </button>
    </div>
  );
}
