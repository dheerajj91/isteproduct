"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { LongWeekendRow } from "@/components/calendar/LongWeekendRow";
import { eventColour } from "@/components/calendar/MonthCalendar";
import { calendarPage as t } from "@/content/site";
import { motionMs, prefersReducedMotion } from "@/lib/browser-store";
import { formatDay, type LongWeekend } from "@/lib/calendar";
import { formatTime } from "@/lib/format";
import type { EventItem, Holiday } from "@/lib/types";

/*
  Under the calendar (design v29):
  - the day panel: the chosen day's holidays, long weekend and events.
    More than 4 events are grouped into Morning, Afternoon, Evening and
    Late night.
  - on phones only, "This month": every event and holiday of the month as a
    list (the day boxes are too small for names there).
*/

/* ---------- One row: a coloured bar, a bold line and a small line ---------- */
function Row({ colour, title, detail }: { colour: string; title: React.ReactNode; detail: string }) {
  return (
    <div style={{ "--c": colour } as CSSProperties} className="flex flex-wrap items-center gap-3 border-t border-line py-3">
      <i aria-hidden="true" className="w-1.5 shrink-0 self-stretch rounded-md bg-(--c)" />
      <div className="min-w-0 flex-1">
        {title}
        <small className="text-[13px] text-grey">{detail}</small>
      </div>
    </div>
  );
}

const holidayColour = (h: Holiday) => (h.kind === "holiday" ? "var(--color-verm)" : "var(--color-olive)");
const holidayName = (h: Holiday) => `${h.kind === "holiday" ? "★" : "✿"} ${h.name}${h.dateNote ? "~" : ""}`;

function HolidayRow({ holiday }: { holiday: Holiday }) {
  const note = holiday.dateNote === "moon" ? t.moonNote : holiday.dateNote === "approx" ? t.approxNote : null;
  return (
    <Row
      colour={holidayColour(holiday)}
      title={<b className={`block ${holiday.kind === "holiday" ? "text-verm-dark" : "text-olive-dark"}`}>{holidayName(holiday)}</b>}
      detail={[holiday.kind === "holiday" ? t.publicHoliday : t.cityDay, note].filter(Boolean).join(" · ")}
    />
  );
}

function EventRow({ event, areaName }: { event: EventItem; areaName: string }) {
  return (
    <Row
      colour={eventColour(event.categorySlug)}
      title={
        <Link href={`/events/${event.slug}`} className="block font-bold underline decoration-line underline-offset-4 hover:decoration-ink">
          {event.title}
        </Link>
      }
      detail={`${formatTime(event.time)} · ${event.venue}, ${areaName}`}
    />
  );
}

/* ---------- The day panel ---------- */
type PanelProps = {
  day: number;
  events: EventItem[];
  holidays: Holiday[];
  weekend: LongWeekend | null;
  areaNames: Record<string, string>;
};

export function DayPanel({ day, events, holidays, weekend, areaNames }: PanelProps) {
  // Fade up a little when another day is picked (not on first load, not with "reduce motion")
  const panel = useRef<HTMLDivElement>(null);
  const shownDay = useRef(day);
  useLayoutEffect(() => {
    if (shownDay.current === day) return;
    shownDay.current = day;
    const el = panel.current;
    if (!el || prefersReducedMotion()) return;
    const duration = motionMs(el, "--motion-panel");
    el.animate([{ opacity: 0, transform: "translateY(10px) rotate(.4deg)" }, { opacity: 1, transform: "rotate(.4deg)" }], { duration, easing: "ease-out" });
  }, [day]);

  const eventRow = (e: EventItem) => <EventRow key={e.id} event={e} areaName={areaNames[e.areaSlug] ?? e.areaSlug} />;

  // More than 4 events: group them by time of day
  const grouped =
    events.length > 4
      ? t.timesOfDay
          .map((g) => ({ ...g, list: events.filter((e) => Number(e.time.slice(0, 2)) >= g.from && Number(e.time.slice(0, 2)) < g.to) }))
          .filter((g) => g.list.length)
      : null;

  return (
    <div
      ref={panel}
      className="relative rotate-[.4deg] rounded-2xl border-[2.5px] border-ink bg-[color-mix(in_srgb,var(--color-gold)_20%,var(--color-paper))] px-[22px] py-5 shadow-[6px_6px_0_var(--color-gold)] before:absolute before:-top-3 before:left-[46%] before:h-[22px] before:w-[70px] before:-rotate-3 before:border before:border-dashed before:border-ink/30 before:bg-verm/70 before:content-['']"
    >
      <h3 className="mb-2.5 font-hand text-[26px] font-bold">
        {formatDay(day)}
        {events.length > 1 && " "}
        {events.length > 1 && (
          <em className="ml-1 rounded-full bg-verm px-2.5 py-0.5 align-middle font-sans text-[13px] font-bold text-paper not-italic">
            {t.eventCount(events.length)}
          </em>
        )}
      </h3>

      {holidays.map((h) => (
        <HolidayRow key={h.name} holiday={h} />
      ))}
      {weekend && <LongWeekendRow weekend={weekend} />}

      {grouped
        ? grouped.map((g) => (
            <section key={g.label} aria-label={t.groupHeading(g.label, g.list.length)}>
              <h4 className="mt-3.5 border-b-2 border-dashed border-line pb-0.5 font-hand text-[15px] font-bold text-verm-dark">
                {t.groupHeading(g.label, g.list.length)}
              </h4>
              {g.list.map(eventRow)}
            </section>
          ))
        : events.map(eventRow)}

      {!events.length && !holidays.length && !weekend && (
        <p className="text-grey">
          {t.nothingOn}{" "}
          <Link href="/submit" className="font-bold text-verm-dark underline underline-offset-4">
            {t.submitOne}
          </Link>
        </p>
      )}
    </div>
  );
}

/* ---------- "This month" (phones only) ---------- */
type ListProps = {
  /** Every day of the month that has something on, in order */
  days: { day: number; events: EventItem[]; holidays: Holiday[] }[];
  onSelect: (day: number) => void;
};

export function MonthList({ days, onSelect }: ListProps) {
  const items = days.flatMap(({ day, events, holidays }) => [
    ...holidays.map((h) => ({ key: `${day}-${h.name}`, day, colour: holidayColour(h), text: holidayName(h) })),
    ...events.map((e) => ({ key: e.id, day, colour: eventColour(e.categorySlug), text: e.title })),
  ]);
  if (!items.length) return null;

  return (
    <div className="grid gap-2 min-[701px]:hidden">
      <h3 className="mb-0.5 font-hand text-[22px] font-bold">{t.thisMonth}</h3>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onSelect(item.day)}
          style={{ "--c": item.colour } as CSSProperties}
          className="flex cursor-pointer items-center gap-2 rounded-[10px] border-2 border-ink bg-paper px-2.5 py-2 text-left text-sm font-semibold text-ink shadow-[2px_2px_0_var(--color-ink)]"
        >
          <i aria-hidden="true" className="w-1.5 shrink-0 self-stretch rounded-[3px] bg-(--c)" />
          <span>
            <b>{formatDay(item.day, "weekday")}</b> {item.text}
          </span>
        </button>
      ))}
    </div>
  );
}
