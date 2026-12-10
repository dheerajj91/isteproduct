"use client";

import { useMemo, useState } from "react";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { eventsByDay, holidaysByDay, mumbaiToday, partsOf, useMumbaiToday, addMonths } from "@/lib/calendar";
import { dayOf, isExpired } from "@/lib/events";
import type { EventItem, Holiday } from "@/lib/types";

export type CalendarBrowserProps = {
  events: EventItem[];
  holidays: Holiday[];
};

/*
  Everything on the Calendar page that changes when you click: which month
  is shown and which day is chosen.
  It starts on the day of the next event (like design v29), or today if
  there's none. "Today" is Mumbai's date, so it's right for visitors abroad.
*/
export function CalendarBrowser({ events, holidays }: CalendarBrowserProps) {
  const browserToday = useMumbaiToday(); // null until the page runs in the browser
  const ready = browserToday !== null;
  const today = browserToday ?? mumbaiToday(0); // placeholder while hidden (see below)

  // Expired events are hidden, like everywhere else on the site.
  const live = useMemo(() => (ready ? events.filter((e) => !isExpired(e, today)) : events), [events, ready, today]);
  const byDay = useMemo(() => eventsByDay(live), [live]);
  const holidaysOn = useMemo(() => holidaysByDay(holidays), [holidays]);

  // Where it starts: the next event's day, else today.
  const nextEventDay = live.map((e) => dayOf(e.eventDate)).filter((d) => d >= today).sort((a, b) => a - b)[0];
  const startDay = nextEventDay ?? today;

  // null = not changed yet, so follow the start day
  const [chosenDay, setChosenDay] = useState<number | null>(null);
  const [chosenMonth, setChosenMonth] = useState<{ year: number; month: number } | null>(null);
  const selected = chosenDay ?? startDay;
  const view = chosenMonth ?? partsOf(selected);

  const select = (day: number) => {
    setChosenDay(day);
    const p = partsOf(day);
    if (p.year !== view.year || p.month !== view.month) setChosenMonth({ year: p.year, month: p.month });
  };

  return (
    // Hidden until the browser knows today's date, so it never shows the wrong month first.
    <div className={`transition-opacity duration-(--motion-fade) ${ready ? "opacity-100" : "invisible opacity-0"}`}>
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
      />
    </div>
  );
}

