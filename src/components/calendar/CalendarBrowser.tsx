"use client";

import { useMemo, useState } from "react";
import { CalendarFilters } from "@/components/calendar/CalendarFilters";
import { CalendarNote } from "@/components/calendar/CalendarNote";
import { DayPanel, MonthList } from "@/components/calendar/DayPanel";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { addMonths, dayFrom, daysInMonth, eventsByDay, holidaysByDay, longWeekendOf, mumbaiMinute, partsOf, useMumbaiMinute } from "@/lib/calendar";
import { dayOf, isExpired } from "@/lib/events";
import type { EventItem, Holiday } from "@/lib/types";

export type CalendarBrowserProps = {
  events: EventItem[];
  holidays: Holiday[];
  /** Event types for the filter chips (slug + name) */
  types: { slug: string; name: string }[];
  /** Neighbourhood names by slug, for the day panel ("Bandra") */
  areaNames: Record<string, string>;
};

/*
  Everything on the Calendar page that changes when you click: which month
  is shown, which day is chosen, and the filters (event type, Holidays,
  City days).
  It starts on the day of the next event (like design v29), or today if
  there's none. "Today" is Mumbai's date, so it's right for visitors abroad.
*/
export function CalendarBrowser({ events, holidays, types, areaNames }: CalendarBrowserProps) {
  const browserNow = useMumbaiMinute(); // null until the page runs in the browser
  const ready = browserNow !== null;
  const now = browserNow ?? mumbaiMinute(0); // placeholder while hidden (see below)
  const today = Math.floor(now / 1440);

  // Expired events are hidden, like everywhere else on the site.
  const live = useMemo(() => (ready ? events.filter((e) => !isExpired(e, today)) : events), [events, ready, today]);
  // Filters: one event type ("" = all), and Holidays / City days on or off
  const [type, setType] = useState("");
  const [showHolidays, setShowHolidays] = useState(true);
  const [showCityDays, setShowCityDays] = useState(true);

  const byDay = useMemo(() => eventsByDay(live.filter((e) => !type || e.categorySlug === type)), [live, type]);
  const allHolidays = useMemo(() => holidaysByDay(holidays), [holidays]); // long weekends always count every public holiday
  const holidaysOn = useMemo(
    () => holidaysByDay(holidays.filter((h) => (h.kind === "holiday" ? showHolidays : showCityDays))),
    [holidays, showHolidays, showCityDays],
  );
  const weekendOf = (day: number) => (showHolidays ? longWeekendOf(day, allHolidays) : null);
  // Only offer chips for types that have events
  const typeChips = types.filter((o) => live.some((e) => e.categorySlug === o.slug));

  // Where it starts: the next event's day, else today.
  const nextEventDay = live.map((e) => dayOf(e.eventDate)).filter((d) => d >= today).sort((a, b) => a - b)[0];
  const startDay = nextEventDay ?? today;

  // null = not changed yet, so follow the start day
  const [chosenDay, setChosenDay] = useState<number | null>(null);
  const [chosenMonth, setChosenMonth] = useState<{ year: number; month: number } | null>(null);
  const selected = chosenDay ?? startDay;
  const view = chosenMonth ?? partsOf(selected);

  const selectedWeekend = weekendOf(selected);

  // Days of the shown month with something on (for the phones' "This month" list)
  const monthStart = dayFrom(view.year, view.month, 1);
  const monthDays = Array.from({ length: daysInMonth(view.year, view.month) }, (_, i) => monthStart + i)
    .map((day) => ({ day, events: byDay.get(day) ?? [], holidays: holidaysOn.get(day) ?? [] }))
    .filter((d) => d.events.length || d.holidays.length);

  const select = (day: number) => {
    setChosenDay(day);
    const p = partsOf(day);
    if (p.year !== view.year || p.month !== view.month) setChosenMonth({ year: p.year, month: p.month });
  };

  return (
    // Hidden until the browser knows today's date, so it never shows the wrong month first.
    <div className={`transition-opacity duration-(--motion-fade) ${ready ? "opacity-100" : "invisible opacity-0"}`}>
      <CalendarNote events={live} holidays={holidays} today={today} now={now} />
      <CalendarFilters
        types={typeChips}
        type={type}
        onType={setType}
        showHolidays={showHolidays}
        onHolidays={setShowHolidays}
        showCityDays={showCityDays}
        onCityDays={setShowCityDays}
      />
      <MonthCalendar
        year={view.year}
        month={view.month}
        today={today}
        selected={selected}
        onSelect={select}
        onMonth={(by) => setChosenMonth(addMonths(view.year, view.month, by))}
        onToday={() => {
          setChosenDay(today);
          setChosenMonth(partsOf(today));
        }}
        events={byDay}
        holidays={holidaysOn}
        longWeekendOf={weekendOf}
      />

      {/* Below the calendar: the chosen day, then (phones only) the month as a list */}
      <div className="mx-auto mt-[26px] flex max-w-[760px] flex-col gap-[22px]">
        <DayPanel
          day={selected}
          events={byDay.get(selected) ?? []}
          holidays={holidaysOn.get(selected) ?? []}
          weekend={selectedWeekend}
          areaNames={areaNames}
        />
        <MonthList days={monthDays} onSelect={select} />
      </div>
    </div>
  );
}

