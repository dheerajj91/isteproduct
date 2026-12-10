"use client";

import type { CSSProperties } from "react";
import { eventColour } from "@/components/calendar/MonthCalendar";
import { calendarPage as t } from "@/content/site";

/*
  The Calendar's filter chips (design v29):
  - one chip per event type, in its colour. Pick one to see only that
    type; pick it again to see all types.
  - on the right: ★ Holidays and ✿ City days switch those on and off.
  Every chip is a real on/off button (aria-pressed).
*/
const chip =
  "inline-flex cursor-pointer items-center gap-[7px] rounded-full border-2 bg-paper px-3 py-1.5 text-[13px] font-semibold text-ink transition-[translate,border-color,opacity] duration-200 max-[700px]:px-2.5 max-[700px]:py-[5px] max-[700px]:text-xs";

type Props = {
  types: { slug: string; name: string }[];
  /** The chosen type's slug, "" = all types */
  type: string;
  onType: (slug: string) => void;
  showHolidays: boolean;
  onHolidays: (on: boolean) => void;
  showCityDays: boolean;
  onCityDays: (on: boolean) => void;
};

export function CalendarFilters({ types, type, onType, showHolidays, onHolidays, showCityDays, onCityDays }: Props) {
  // When one type is picked, the other chips fade a little
  const look = (pressed: boolean) => (pressed ? "-translate-y-0.5 border-ink" : `border-line ${type ? "opacity-55" : ""}`);

  return (
    <div role="group" aria-label={t.filtersLabel} className="mb-3 flex w-full flex-wrap gap-2">
      {types.map((o) => (
        <button
          key={o.slug}
          type="button"
          aria-pressed={type === o.slug}
          onClick={() => onType(type === o.slug ? "" : o.slug)}
          style={{ "--c": eventColour(o.slug) } as CSSProperties}
          className={`${chip} ${look(type === o.slug)}`}
        >
          <i aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-(--c)" />
          {o.name}
        </button>
      ))}

      {/* The two switches stay together, on the right */}
      <div className="ml-auto flex gap-2">
        <button type="button" aria-pressed={showHolidays} onClick={() => onHolidays(!showHolidays)} className={`${chip} ${look(showHolidays)}`}>
          <i aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-verm" />
          {t.holidays}
        </button>
        <button
          type="button"
          aria-pressed={showCityDays}
          onClick={() => onCityDays(!showCityDays)}
          className={`${chip} ${look(showCityDays)} border-olive! ${showCityDays ? "bg-olive/12" : ""}`}
        >
          <i aria-hidden="true" className="h-2.5 w-2.5 rounded-full shadow-[inset_0_0_0_2px_var(--color-olive)]" />
          {t.cityDays}
        </button>
      </div>
    </div>
  );
}
