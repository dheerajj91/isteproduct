"use client";

import { calendarPage as t } from "@/content/site";
import { formatDay, type LongWeekend } from "@/lib/calendar";
import { openMyLocal } from "@/lib/ui-store";

/** "Long weekend: N days off", the dates, and "Plan this" (opens My Local). Design v29. */
export function LongWeekendRow({ weekend }: { weekend: LongWeekend }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line py-3">
      <i aria-hidden="true" className="w-1.5 shrink-0 self-stretch rounded-md bg-gold" />
      <div className="min-w-0 flex-1">
        <b className="block">{t.longWeekend(weekend.days)}</b>
        <small className="text-[13px] text-grey">{t.longWeekendRange(formatDay(weekend.from, "short"), formatDay(weekend.to, "short"))}</small>
      </div>
      <button
        type="button"
        onClick={openMyLocal}
        aria-haspopup="dialog"
        className="cursor-pointer rounded-lg border-2 border-ink bg-gold px-3 py-2 text-[13px] font-bold whitespace-nowrap text-ink"
      >
        {t.planThis}
      </button>
    </div>
  );
}
