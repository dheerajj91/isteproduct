"use client";
// Runs in the browser: the filters react instantly, and it needs today's
// date (to hide past events and for "This weekend" etc.).

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { eventsPage as t } from "@/content/site";
import { NoSearchResults, SearchBox } from "@/components/ui/SearchBox";
import { search as searchText } from "@/content/site";
import { useToday } from "@/lib/browser-store";
import { inOption, type CategoryOption } from "@/lib/categories";
import { DATE_FILTERS, isExpired, type DateFilter } from "@/lib/events";
import { useFadeInNew } from "@/lib/use-fade-in";
import { useSearch } from "@/lib/use-search";
import type { EventItem } from "@/lib/types";
import { EventCard } from "./EventCard";

type Option = { slug: string; name: string };
export type EventsBrowserProps = {
  events: EventItem[];
  types: CategoryOption[]; // child categories of "Events" that have events
  areas: Option[]; // neighbourhoods that have events
};

const label = "flex items-center gap-2 text-sm";
const select =
  "min-h-11 rounded-lg border-[1.5px] border-cream/60 bg-night px-3 py-2 text-sm text-cream";

/** Filters (Type, Area, Date) + the grid of event cards. */
export function EventsBrowser({ events, types, areas, urlArea = null }: EventsBrowserProps & { urlArea?: string | null }) {
  const today = useToday(); // null until the page is running in the browser
  const [type, setType] = useState("");
  // null = not touched yet, so use ?area= from the address (the map ticket's link)
  const [areaChoice, setAreaChoice] = useState<string | null>(null);
  const [date, setDate] = useState<DateFilter>("any");
  const area = areaChoice ?? areas.find((a) => a.slug === urlArea)?.slug ?? "";
  const search = useSearch("event");
  const gridRef = useFadeInNew<HTMLDivElement>(); // events that newly appear fade in

  const nameOf = (list: Option[], slug: string) => list.find((o) => o.slug === slug)?.name ?? slug;

  const shown = events.filter(
    (e) =>
      search.matches(e.id) &&
      (today === null || !isExpired(e, today)) &&
      inOption(e.categorySlug, types.find((o) => o.slug === type)) &&
      (!area || e.areaSlug === area) &&
      (today === null || DATE_FILTERS[date](e, today)),
  );

  return (
    <>
      <SearchBox look="dark" value={search.query} onChange={search.setQuery} placeholder={searchText.placeholders.event} className="mt-5.5" />
      <div className="mt-3 mb-7.5 flex flex-wrap gap-3">
        <label className={label}>
          {t.filters.type}
          <select value={type} onChange={(e) => setType(e.target.value)} className={select}>
            <option value="">{t.filters.allTypes}</option>
            {types.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
          </select>
        </label>
        <label className={label}>
          {t.filters.area}
          <select value={area} onChange={(e) => setAreaChoice(e.target.value)} className={select}>
            <option value="">{t.filters.allAreas}</option>
            {areas.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
          </select>
        </label>
        <label className={label}>
          {t.filters.date}
          <select value={date} onChange={(e) => setDate(e.target.value as DateFilter)} className={select}>
            {(Object.keys(t.filters.dates) as DateFilter[]).map((k) => (
              <option key={k} value={k}>{t.filters.dates[k]}</option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" aria-live="polite" className="-mt-3 mb-4.5 font-bold">
        {t.count(shown.length)}
      </p>

      <div ref={gridRef} className="grid gap-6 desk:grid-cols-3">
        {shown.map((e, i) => (
          <EventCard
            key={e.id}
            event={e}
            categoryName={nameOf(types, e.categorySlug)}
            areaName={nameOf(areas, e.areaSlug)}
            pictureVariant={i}
          />
        ))}
      </div>
      {shown.length === 0 &&
        (search.active ? (
          <NoSearchResults dark query={search.query} onClear={search.clear} />
        ) : (
          <p className="mt-4.5 font-bold">{t.empty}</p>
        ))}
    </>
  );
}

/** Same, but starts with the Area from the address (/events?area=bandra). */
export function EventsBrowserFromUrl(props: EventsBrowserProps) {
  const urlArea = useSearchParams().get("area");
  return <EventsBrowser {...props} urlArea={urlArea} />;
}
