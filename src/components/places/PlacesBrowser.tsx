"use client";
// Runs in the browser: badges, chips and the Area dropdown react instantly.

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { placesPage as t } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Doodle } from "@/components/ui/Doodle";
import { NoSearchResults, SearchBox } from "@/components/ui/SearchBox";
import { search as searchText } from "@/content/site";
import type { CategoryOption } from "@/lib/categories";
import { FIRST_PAGE, inCategory, PLACE_FILTERS, type PlaceFilter } from "@/lib/places";
import { useFadeInNew } from "@/lib/use-fade-in";
import { useSearch } from "@/lib/use-search";
import type { Place } from "@/lib/types";
import { PlaceCard } from "./PlaceCard";

type Area = { slug: string; name: string };
export type PlacesBrowserProps = {
  places: Place[];
  areas: Area[];
  /** The badges: the place categories from the data (the "All places" badge is added here). */
  badges: CategoryOption[];
  /** Card label for each category slug, e.g. { cafes: "Cafe" }. */
  cardLabels: Record<string, string>;
};

const chip = "h-11 cursor-pointer rounded-full border-[1.5px] px-5 text-sm";
const chipOff = "border-sand bg-transparent text-ink";
const chipOn = "border-indigo bg-indigo text-white";

export function PlacesBrowser({ places, areas, badges, cardLabels, urlArea = null }: PlacesBrowserProps & { urlArea?: string | null }) {
  const [category, setCategory] = useState<string | null>(null); // null = all places
  const [filters, setFilters] = useState<PlaceFilter[]>([]);
  // null = not touched yet, so use ?area= from the address (the map ticket's "See places here")
  const [areaChoice, setAreaChoice] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  // "Show all": the button disappears, so move focus to the first newly shown place.
  const listRef = useRef<HTMLUListElement>(null);
  useFadeInNew(listRef); // places that newly appear fade in
  const focusNewPlaces = useRef(false);
  useEffect(() => {
    if (!showAll || !focusNewPlaces.current) return;
    focusNewPlaces.current = false;
    listRef.current?.querySelectorAll<HTMLAnchorElement>("a[href^='/places/']")[FIRST_PAGE]?.focus();
  }, [showAll]);
  const search = useSearch("place");
  const typeSearch = (q: string) => { search.setQuery(q); setShowAll(false); };

  const area = areaChoice ?? areas.find((a) => a.slug === urlArea)?.slug ?? "";
  const areaName = (slug: string) => areas.find((a) => a.slug === slug)?.name ?? slug;

  // Every change starts again from the first 8 cards (like the design).
  const pickCategory = (c: string | null) => {
    if (c === null) { setCategory(null); setFilters([]); setAreaChoice(""); } // "All places" resets everything
    else setCategory(category === c ? null : c); // clicking the same badge again = all
    setShowAll(false);
  };
  const toggleFilter = (f: PlaceFilter) => {
    setFilters(filters.includes(f) ? filters.filter((x) => x !== f) : [...filters, f]);
    setShowAll(false);
  };
  const pickArea = (slug: string) => { setAreaChoice(slug); setShowAll(false); };
  const reset = () => { setCategory(null); setFilters([]); setAreaChoice(""); setShowAll(false); search.clear(); };

  const badge = badges.find((b) => b.slug === category);
  const allBadges = [
    ...badges.map((b) => ({ category: b.slug as string | null, label: b.name, tagline: b.tagline ?? "" })),
    { category: null, label: t.allBadge.label, tagline: t.allBadge.tagline },
  ];

  const matching = places.filter(
    (p) => search.matches(p.id) && inCategory(p, badge) && (!area || p.areaSlug === area) && filters.every((f) => PLACE_FILTERS[f](p)),
  );
  const shown = showAll ? matching : matching.slice(0, FIRST_PAGE);
  const near = area ? ` near ${areaName(area)}` : "";

  return (
    <>
      {/* Round "station" badges: 2 per row on phones, 4 on wider screens */}
      <div className="grid grid-cols-2 gap-x-5 gap-y-9 desk:grid-cols-4">
        {allBadges.map((b) => {
          const on = b.category === category;
          return (
            <button
              key={b.label}
              type="button"
              aria-pressed={on}
              onClick={() => pickCategory(b.category)}
              className="group flex cursor-pointer flex-col items-center gap-3.5 text-center font-medium transition-transform duration-300 odd:-rotate-1 even:rotate-1 hover:-translate-y-1.5 hover:rotate-0 hover:animate-wiggle"
            >
              <span className={`relative grid aspect-square w-[124px] place-items-center rounded-full border-[14px] ${on ? "border-indigo" : "border-verm"}`}>
                <b className="absolute -inset-x-[30px] bg-indigo py-[9px] text-center text-xs leading-none font-bold text-white">
                  {b.label.toUpperCase()}
                </b>
              </span>
              <span className={on ? "font-bold underline underline-offset-4" : ""}>{b.tagline}</span>
            </button>
          );
        })}
      </div>

      {/* Filter chips + the Area dropdown (styled like a chip) */}
      <SearchBox value={search.query} onChange={typeSearch} placeholder={searchText.placeholders.place} className="mt-11" />
      <div role="group" aria-label={t.filtersLabel} className="mt-3 mb-4 flex flex-wrap gap-2.5">
        {(Object.keys(t.filters) as PlaceFilter[]).map((f) => {
          const on = filters.includes(f);
          return (
            <button key={f} type="button" aria-pressed={on} onClick={() => toggleFilter(f)} className={`${chip} ${on ? `${chipOn} before:content-['✓_']` : chipOff}`}>
              {t.filters[f]}
            </button>
          );
        })}
        <select aria-label={t.area.label} value={area} onChange={(e) => pickArea(e.target.value)} className={`${chip} ${area ? chipOn : chipOff}`}>
          <option value="">{t.area.label}: {t.area.all}</option>
          {areas.map((a) => <option key={a.slug} value={a.slug}>{t.area.label}: {a.name}</option>)}
        </select>
      </div>

      {area && (
        <div className="mb-3.5 rounded-lg bg-gold px-4 py-2 text-[15px] text-ink">
          {t.near} <b>{areaName(area)}</b> ·{" "}
          <button type="button" onClick={() => pickArea("")} className="min-h-9 cursor-pointer px-1.5 font-bold underline">
            {t.clear}
          </button>
        </div>
      )}

      <p role="status" aria-live="polite" className="mb-4 font-bold text-indigo">
        {t.count(shown.length, matching.length, near)}
      </p>

      <ul ref={listRef} className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
        {shown.map((p, i) => <PlaceCard key={p.id} place={p} areaName={areaName(p.areaSlug)} categoryLabel={cardLabels[p.categorySlug] ?? p.categorySlug} pictureVariant={i} />)}
      </ul>

      {matching.length === 0 && search.active && <NoSearchResults query={search.query} onClear={search.clear} />}
      {matching.length === 0 && !search.active && (
        <div className="rounded-xl border-2 border-dashed border-line bg-paper px-4 py-10 text-center font-display text-[22px] font-bold text-indigo">
          <Doodle name="taxi" className="mx-auto mb-1.5 h-[54px] w-[72px]" />
          <p>{t.empty}</p>
          <Button variant="outline" onClick={reset} className="mt-3.5 font-sans">{t.reset}</Button>
        </div>
      )}

      {!showAll && matching.length > FIRST_PAGE && (
        <div className="mt-7 text-center">
          <Button variant="outline" onClick={() => { focusNewPlaces.current = true; setShowAll(true); }}>{t.more}</Button>
        </div>
      )}
    </>
  );
}

/** Same, but starts with the Area from the address (/places?area=bandra). */
export function PlacesBrowserFromUrl(props: PlacesBrowserProps) {
  return <PlacesBrowser {...props} urlArea={useSearchParams().get("area")} />;
}
