"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { Doodle, type DoodleName } from "@/components/ui/Doodle";
import { calendarPage as t } from "@/content/site";
import { prefersReducedMotion } from "@/lib/browser-store";
import { addMonths, dayFrom, daysInMonth, formatDay, isWeekend, partsOf, type LongWeekend } from "@/lib/calendar";
import type { EventItem, Holiday } from "@/lib/types";

/*
  The scrapbook month calendar (design v29): a stamp-edged frame in the
  month's colour, bunting, the month and year, ← / Today / →, two doodles
  that change every month, weekday headers, the days and a caption.

  Keyboard: the days are ONE Tab stop. Arrow keys move a day (left/right)
  or a week (up/down), Home/End go to the start/end of the week, and
  Page Up/Page Down change the month. Moving to a day also picks it.
*/

/** Each month's two doodles and frame colour, January first (design v29). */
const MONTHS: { doodles: [DoodleName, DoodleName]; colour: string }[] = [
  { doodles: ["kite", "chai"], colour: "indigo" },
  { doodles: ["heart", "chai"], colour: "verm" },
  { doodles: ["star", "vadapav"], colour: "gold" },
  { doodles: ["mango", "sun"], colour: "olive" },
  { doodles: ["sun", "tiffin"], colour: "gold" },
  { doodles: ["cloud", "auto"], colour: "indigo" },
  { doodles: ["cloud", "chai"], colour: "indigo" },
  { doodles: ["vadapav", "star"], colour: "olive" },
  { doodles: ["auto", "star"], colour: "verm" },
  { doodles: ["dandiya", "diya"], colour: "verm" },
  { doodles: ["diya", "tiffin"], colour: "gold" },
  { doodles: ["tree", "taxi"], colour: "indigo" },
];

/** The colour of an event type, from globals.css (any type without its own colour gets "other"). */
export const eventColour = (categorySlug: string) =>
  `var(--color-event-${categorySlug}, var(--color-event-other))`;

/* Bunting along the top: a wavy string with flags in four colours */
const BUNTING_FLAGS = ["fill-verm", "fill-gold", "fill-olive", "fill-indigo"];
const bunting = Array.from({ length: 15 }, (_, i) => {
  const x = 20 + i * 40;
  const f = (x % 150) / 150;
  const y = 4 + 48 * f * (1 - f);
  return { d: `M${x - 9} ${y + 1}L${x + 9} ${y + 1}L${x} ${y + 23}Z`, fill: BUNTING_FLAGS[i % 4] };
});

// Weekday headers: little pills in three colours
const WEEKDAY_PILL = ["bg-verm/28", "bg-gold/34", "bg-olive/30"];

// The ← → and Today buttons: chunky sticker buttons
const stickerButton =
  "cursor-pointer rounded-[10px] border-[2.5px] border-ink bg-paper font-bold text-ink shadow-[3px_3px_0_var(--color-ink)] transition-[translate,box-shadow] duration-150 " +
  "hover:-translate-x-px hover:-translate-y-0.5 hover:shadow-[4px_5px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)]";

type Props = {
  year: number;
  month: number; // 0 = January
  /** Today in Mumbai (day number) */
  today: number;
  /** The chosen day (day number) */
  selected: number;
  onSelect: (day: number) => void;
  /** Show another month: -1 = previous, 1 = next */
  onMonth: (by: number) => void;
  onToday: () => void;
  events: Map<number, EventItem[]>;
  holidays: Map<number, Holiday[]>;
  /** The long weekend a day is part of (null when Holidays are switched off) */
  longWeekendOf: (day: number) => LongWeekend | null;
};

/** The gold "days off" bar along the bottom of a day. It's cut into one
    piece per week row, and the first piece says "N days off". */
type WeekendBar = { start: boolean; end: boolean; label: string | null };

export function MonthCalendar({ year, month, today, selected, onSelect, onMonth, onToday, events, holidays, longWeekendOf }: Props) {
  const first = dayFrom(year, month, 1);
  const count = daysInMonth(year, month);
  const days = Array.from({ length: count }, (_, i) => first + i);
  const blanks = partsOf(first).weekday; // empty boxes before the 1st (weeks start on Sunday)
  const look = MONTHS[month];
  const monthName = formatDay(first, "month");

  const weekendBar = (day: number, weekend: LongWeekend): WeekendBar => {
    const { weekday } = partsOf(day);
    const start = day === weekend.from || weekday === 0 || day === first;
    const end = day === weekend.to || weekday === 6 || day === first + count - 1;
    return { start, end, label: start && !end ? t.daysOff(weekend.days) : null };
  };

  // Only one day can be reached with Tab: the chosen day, else today, else the 1st.
  const inMonth = (day: number) => day >= first && day < first + count;
  const tabDay = inMonth(selected) ? selected : inMonth(today) ? today : first;

  /* ---- Keyboard: arrows move between days ---- */
  const grid = useRef<HTMLDivElement>(null);
  const focusDay = useRef<number | null>(null);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = Number((e.target as HTMLElement).dataset.day);
    if (!from) return;
    const { year: y, month: m, date, weekday } = partsOf(from);
    const sameDateIn = (by: number) => {
      const next = addMonths(y, m, by);
      return dayFrom(next.year, next.month, Math.min(date, daysInMonth(next.year, next.month)));
    };
    const to = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      ArrowUp: from - 7,
      ArrowDown: from + 7,
      Home: from - weekday,
      End: from + 6 - weekday,
      PageUp: sameDateIn(-1),
      PageDown: sameDateIn(1),
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    focusDay.current = to;
    onSelect(to); // the page switches month if needed
  };
  // After the move has been drawn, put keyboard focus on the new day.
  useEffect(() => {
    if (focusDay.current === null) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focusDay.current}"]`)?.focus();
    focusDay.current = null;
  });

  /* ---- The month slides in from the side it came from ---- */
  const header = useRef<HTMLDivElement>(null);
  const shown = useRef(year * 12 + month);
  useLayoutEffect(() => {
    const now = year * 12 + month;
    const dir = Math.sign(now - shown.current);
    shown.current = now;
    if (!dir || prefersReducedMotion() || !header.current || !grid.current) return;
    const duration = parseFloat(getComputedStyle(grid.current).getPropertyValue("--motion-month")) || 0;
    const slide = (el: HTMLElement, px: number) =>
      el.animate([{ opacity: 0, transform: `translateX(${dir * px}px)` }, { opacity: 1, transform: "none" }], {
        duration,
        easing: "cubic-bezier(.2,.8,.2,1)",
      });
    slide(header.current, 30);
    slide(grid.current, 48);
  }, [year, month]);

  return (
    // The frame: the month's colour with a stamp edge, slightly tilted
    <div
      style={{ "--month": `var(--color-${look.colour})` } as CSSProperties}
      className="stamp-edge relative -rotate-[.4deg] rounded-md bg-(--month) p-[22px] shadow-[6px_7px_0_var(--color-ink)] transition-[background-color] duration-600 max-[700px]:p-3.5"
    >
      <div className="relative overflow-hidden rounded-[10px] bg-paper px-[18px] pb-[18px] max-[700px]:px-2 max-[700px]:pb-3">
        {/* Bunting */}
        <svg viewBox="0 0 600 44" preserveAspectRatio="none" aria-hidden="true" className="-mx-[18px] block h-[30px] w-[calc(100%+36px)] max-[700px]:-mx-2 max-[700px]:w-[calc(100%+16px)]">
          <path d="M0 4Q75 28 150 4Q225 28 300 4Q375 28 450 4Q525 28 600 4" className="fill-none stroke-ink" strokeWidth={2} />
          {bunting.map((flag) => (
            <path key={flag.d} d={flag.d} className={`${flag.fill} stroke-ink`} strokeWidth={1.5} strokeLinejoin="round" />
          ))}
        </svg>

        {/* Month header: ←, doodle, month + year + Today, doodle, → */}
        <div ref={header} className="group relative mb-2 flex items-center justify-center gap-2 max-[700px]:gap-1">
          <button type="button" onClick={() => onMonth(-1)} aria-label={t.previousMonth} className={`${stickerButton} min-h-11 min-w-11 text-lg`}>
            ←
          </button>
          <Doodle name={look.doodles[0]} className="h-[clamp(40px,7vw,68px)] w-[clamp(40px,7vw,68px)] text-ink transition-transform duration-400 group-hover:-rotate-6 group-hover:scale-105" />
          <div className="flex min-w-0 flex-col items-center gap-0.5">
            {/* Read out when the month changes */}
            <h2 aria-live="polite" className="text-center font-hand text-[clamp(30px,4.5vw,44px)] leading-none font-bold text-indigo">
              {monthName}
              <span className="block text-[clamp(18px,2.4vw,24px)] leading-snug text-verm-dark">
                <span className="sr-only"> </span>
                {year}
              </span>
            </h2>
            <button type="button" onClick={onToday} className={`${stickerButton} mt-0.5 min-h-7 px-3.5 text-[13px] shadow-[2px_2px_0_var(--color-ink)]`}>
              {t.today}
            </button>
          </div>
          <Doodle name={look.doodles[1]} className="h-[clamp(40px,7vw,68px)] w-[clamp(40px,7vw,68px)] text-ink transition-transform duration-400 group-hover:-rotate-6 group-hover:scale-105" />
          <button type="button" onClick={() => onMonth(1)} aria-label={t.nextMonth} className={`${stickerButton} min-h-11 min-w-11 text-lg`}>
            →
          </button>
          {/* Little sparkles (just one on phones) */}
          <Doodle name="star" filled className="absolute top-0 left-[22%] h-[22px] w-[22px] animate-[dot-pulse_3s_ease-in-out_infinite] text-ink opacity-90 max-[700px]:hidden" />
          <Doodle name="star" filled className="absolute right-[20%] bottom-1 h-[22px] w-[22px] animate-[dot-pulse_3s_ease-in-out_.8s_infinite] text-ink opacity-90" />
          <Doodle name="star" className="absolute -top-0.5 right-[30%] h-4 w-4 animate-[dot-pulse_3s_ease-in-out_1.5s_infinite] text-verm opacity-90 max-[700px]:hidden" />
        </div>

        {/* Weekday headers (each day's own label already says its weekday) */}
        <div aria-hidden="true" className="mb-2 grid grid-cols-7 gap-2 text-center max-[700px]:gap-1">
          {t.weekdays.map((name, i) => (
            <span key={name} className={`rounded-full pt-[5px] pb-[3px] font-hand text-[15px] font-bold text-ink ${WEEKDAY_PILL[i % 3]}`}>
              {name}
            </span>
          ))}
        </div>

        {/* The days */}
        <div
          ref={grid}
          role="group"
          aria-label={t.gridLabel(`${monthName} ${year}`)}
          aria-describedby="calendar-keys"
          onKeyDown={onKeyDown}
          className="grid grid-cols-7 gap-2 max-[700px]:gap-1"
        >
          {Array.from({ length: blanks }, (_, i) => (
            <span key={`blank-${i}`} aria-hidden="true" />
          ))}
          {days.map((day, i) => {
            const weekend = longWeekendOf(day);
            return (
              <DayCell
                key={day}
                day={day}
                weekend={weekend}
                weekendBar={weekend && weekendBar(day, weekend)}
                tilt={(blanks + i) % 2 === 0 ? "-rotate-[.5deg]" : "rotate-[.5deg]"}
                isToday={day === today}
                isSelected={day === selected}
                tabbable={day === tabDay}
                events={events.get(day) ?? []}
                holidays={holidays.get(day) ?? []}
                onSelect={onSelect}
              />
            );
          })}
        </div>
        <p id="calendar-keys" className="sr-only">{t.keyboardHint}</p>

        <p className="mt-4 text-center font-hand text-[clamp(16px,2.2vw,20px)] font-bold text-verm-dark">{t.captions[month]}</p>
      </div>
    </div>
  );
}

/* ---------- One day ---------- */
type DayProps = {
  day: number;
  weekend: LongWeekend | null;
  weekendBar: WeekendBar | null;
  tilt: string;
  isToday: boolean;
  isSelected: boolean;
  tabbable: boolean;
  events: EventItem[];
  holidays: Holiday[];
  onSelect: (day: number) => void;
};

function DayCell({ day, weekend, weekendBar, tilt, isToday, isSelected, tabbable, events, holidays, onSelect }: DayProps) {
  const { date } = partsOf(day);
  const isHoliday = holidays.some((h) => h.kind === "holiday");
  const isCityDay = holidays.length > 0 && !isHoliday;

  // Background, strongest first: chosen > has events (gold, stronger with more) > holiday > city day > weekend
  const background = isSelected
    ? "bg-gold"
    : events.length
      ? "bg-gold/(--heat)"
      : isHoliday
        ? "bg-verm/9"
        : isCityDay
          ? "bg-olive/8"
          : isWeekend(day)
            ? "bg-gold/12"
            : "bg-paper";
  const border = isSelected || events.length ? "border-solid border-ink" : "border-dashed border-line";

  // Labels shown in the box on laptops: holidays/city days first, then events. Two fit.
  const labels: { key: string; text: string; look: string; colour?: string }[] = [
    ...holidays.map((h) => ({
      key: h.name,
      text: `${h.kind === "holiday" ? "★" : "✿"} ${h.name}${h.dateNote ? "~" : ""}`,
      look:
        h.kind === "holiday"
          ? "border-l-4 border-dashed border-verm bg-verm/14 font-bold text-verm-dark"
          : "border-[1.5px] border-l-4 border-olive bg-paper",
    })),
    ...events.map((e) => ({ key: e.id, text: e.title, look: "border-l-4 border-(--c) bg-(--c)/24", colour: eventColour(e.categorySlug) })),
  ];
  const extraDots = events.slice(Math.max(0, 2 - holidays.length)).slice(0, 14);

  const label = [
    formatDay(day),
    ...(weekend ? [t.longWeekendLabel(weekend.days)] : []),
    ...holidays.map((h) => h.name),
    events.length ? t.eventCount(events.length) : t.noEventsOnDay,
  ].join(", ");

  return (
    <button
      type="button"
      data-day={day}
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      aria-label={label}
      tabIndex={tabbable ? 0 : -1}
      onClick={() => onSelect(day)}
      style={{ "--heat": `${(Math.min(events.length, 8) / 8) * 34}%` } as CSSProperties}
      className={`relative flex min-h-[92px] min-w-0 cursor-pointer flex-col items-stretch gap-[3px] rounded-[14px] border-2 p-2 text-left text-ink transition-[translate,rotate,box-shadow,background-color,border-color] duration-200 hover:-translate-y-1 hover:rotate-0 hover:shadow-[3px_5px_0_var(--color-ink)] max-[700px]:min-h-[58px] max-[700px]:px-1 max-[700px]:py-1.5 ${weekend ? "pb-[26px] hover:z-2 max-[700px]:pb-5" : ""} ${tilt} ${background} ${border} ${
        isSelected ? "shadow-[3px_4px_0_var(--color-ink)] after:absolute after:right-[9px] after:bottom-1 after:text-sm after:content-['✦']" : ""
      }`}
    >
      {/* The date; today gets a tilted red circle */}
      <b
        className={`grid h-7 w-7 shrink-0 place-items-center self-start rounded-full font-hand text-[19px] max-[700px]:text-base ${
          isToday
            ? "-rotate-[8deg] bg-verm text-paper shadow-[0_0_0_3px_var(--color-paper),0_0_0_5px_var(--color-verm)]"
            : isHoliday && !isSelected
              ? "text-verm-dark"
              : ""
        }`}
      >
        {date}
      </b>

      {/* Long weekend: a gold bar along the bottom, joined up across the days */}
      {weekendBar && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[5px] h-4 border-y-[1.5px] border-ink bg-gold max-[700px]:bottom-1 max-[700px]:h-[13px] ${
            weekendBar.start ? "left-1 rounded-l-lg border-l-[1.5px]" : "-left-1.5"
          } ${weekendBar.end ? "right-1 rounded-r-lg border-r-[1.5px]" : "-right-1.5"}`}
        >
          {weekendBar.label && (
            <em className="absolute top-0 left-2 z-3 text-[10.5px] leading-[13px] font-bold whitespace-nowrap text-ink not-italic max-[700px]:left-1.5 max-[700px]:text-[9.5px] max-[700px]:leading-[10px]">
              {weekendBar.label}
            </em>
          )}
        </span>
      )}

      {/* How many events, when there's more than one */}
      {events.length > 1 && (
        <em className="absolute top-1.5 right-2 h-[22px] min-w-[22px] rounded-full bg-verm px-[5px] text-center text-xs leading-[22px] font-bold text-paper not-italic shadow-[0_0_0_2px_var(--color-paper)] max-[700px]:top-[3px] max-[700px]:right-[3px] max-[700px]:h-[18px] max-[700px]:min-w-[18px] max-[700px]:text-[11px] max-[700px]:leading-[18px]">
          {events.length}
        </em>
      )}

      {/* Phones: just a coloured dot per event */}
      {events.length > 0 && (
        <span className="flex flex-wrap gap-1 min-[701px]:hidden">
          {events.map((e) => (
            <i
              key={e.id}
              style={{ "--c": eventColour(e.categorySlug), animationDelay: `${(date % 5) * 0.2}s` } as CSSProperties}
              className="h-[9px] w-[9px] animate-dot-pulse rounded-full bg-(--c)"
            />
          ))}
        </span>
      )}

      {/* Laptops: the names (two fit), then "+N more" and a dot for each event left */}
      {labels.slice(0, 2).map((l) => (
        <small
          key={l.key}
          style={l.colour ? ({ "--c": l.colour } as CSSProperties) : undefined}
          className={`block w-full truncate rounded-[5px] px-1.5 py-0.5 text-[11px] leading-[1.2] font-semibold max-[700px]:hidden ${l.look}`}
        >
          {l.text}
        </small>
      ))}
      {labels.length > 2 && (
        <>
          <small className="block w-full rounded-[5px] border-[1.5px] border-dashed border-ink bg-paper px-1 text-center text-[11px] leading-[1.2] font-bold max-[700px]:hidden">
            {t.more(labels.length - 2)}
          </small>
          <span className="mt-px flex flex-wrap gap-[3px] max-[700px]:hidden">
            {extraDots.map((e) => (
              <i key={e.id} style={{ "--c": eventColour(e.categorySlug) } as CSSProperties} className="h-2 w-2 rounded-full bg-(--c)" />
            ))}
          </span>
        </>
      )}
    </button>
  );
}
