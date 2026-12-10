"use client";

import { calendarPage as t } from "@/content/site";
import { eventMinute, formatDay } from "@/lib/calendar";
import { dayOf } from "@/lib/events";
import { formatEventDate } from "@/lib/format";
import type { EventItem, Holiday } from "@/lib/types";

/*
  The note at the top of the Calendar page (design v29):
  "★ Next holiday: … in N days" and "✿ Next event: …".
  It follows Mumbai's clock, so it changes by itself at midnight.
*/
type Props = {
  events: EventItem[];
  holidays: Holiday[];
  /** Today in Mumbai (day number) */
  today: number;
  /** Now in Mumbai (minute number, see mumbaiMinute) */
  now: number;
};

export function CalendarNote({ events, holidays, today, now }: Props) {
  // The next public holiday (and any others on the same day, e.g. "Independence Day & Parsi New Year")
  const upcoming = holidays.filter((h) => h.kind === "holiday" && dayOf(h.date) >= today);
  const holidayDay = upcoming.length ? Math.min(...upcoming.map((h) => dayOf(h.date))) : null;
  const sameDay = upcoming.filter((h) => dayOf(h.date) === holidayDay);
  const moonBased = sameDay.some((h) => h.dateNote === "moon");

  // The next event that hasn't started yet
  const nextEvent = events.filter((e) => eventMinute(e) >= now).sort((a, b) => eventMinute(a) - eventMinute(b))[0];

  return (
    <aside className="relative my-4 mb-6 grid rotate-[.4deg] grid-cols-2 gap-x-[22px] gap-y-1.5 rounded-md border-[2.5px] border-ink bg-paper px-6 pt-[22px] pb-4 shadow-[5px_6px_0_var(--color-ink)] max-[700px]:grid-cols-1 max-[700px]:gap-3 max-[700px]:px-4 max-[700px]:pt-5 max-[700px]:pb-3.5">
      <div className="min-w-0">
        <small className={label}>{t.nextHoliday}</small>
        {holidayDay !== null ? (
          <>
            <b className={headline}>
              {sameDay.map((h) => h.name + (h.dateNote === "moon" ? "~" : "")).join(" & ")} {t.inDays(holidayDay - today)}
            </b>
            <span className={detail}>
              {formatDay(holidayDay, "short")}
              {moonBased && ` · ${t.moonNote}`}
            </span>
          </>
        ) : (
          <>
            <b className={headline}>{t.noHolidays}</b>
            <span className={detail}>{t.noHolidaysHint}</span>
          </>
        )}
      </div>

      <div className="min-w-0 border-l-2 border-dashed border-line pl-[22px] max-[700px]:border-t-2 max-[700px]:border-l-0 max-[700px]:pt-3 max-[700px]:pl-0">
        <small className={label}>{t.nextEvent}</small>
        {nextEvent ? (
          <>
            <b className={headline}>{nextEvent.title}</b>
            <span className={detail}>
              {formatEventDate(nextEvent.eventDate, nextEvent.time, ", ")} · {nextEvent.venue}
            </span>
          </>
        ) : (
          <>
            <b className={headline}>{t.noEvents}</b>
            <span className={detail}>{t.noEventsHint}</span>
          </>
        )}
      </div>
    </aside>
  );
}

const label = "block text-xs font-bold tracking-[.08em] text-grey uppercase";
const headline = "block font-hand text-[clamp(20px,3vw,28px)] leading-[1.15] font-bold [overflow-wrap:anywhere] text-indigo";
const detail = "mt-0.5 block text-sm font-semibold text-ink";
