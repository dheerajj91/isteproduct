"use client";
// Runs in the browser: the category chips and "load more" react instantly.

import Link from "next/link";
import { useState } from "react";
import { newsPage as t } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Doodle } from "@/components/ui/Doodle";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { NoSearchResults, SearchBox } from "@/components/ui/SearchBox";
import { search as searchText } from "@/content/site";
import { useToday } from "@/lib/browser-store";
import { inOption, type CategoryOption } from "@/lib/categories";
import { isCurrent, STORIES_PER_PAGE } from "@/lib/news";
import { useSearch } from "@/lib/use-search";
import { LocalUpdates, type Update } from "./LocalUpdates";
import { StoryLabels } from "./StoryParts";

/** A news story with its area and category names already looked up. */
export type Story = {
  id: string;
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  areaName: string;
  readMinutes: number;
};

type Props = {
  stories: Story[];
  updates: Update[];
  /** The chips: the children of "News" in the category data (the team will confirm the final list). */
  categories: CategoryOption[];
};

const chip = "h-11 cursor-pointer rounded-full border-[1.5px] px-5 text-sm";

export function NewsBrowser({ stories, updates, categories }: Props) {
  const today = useToday(); // null until the page is running in the browser
  const [category, setCategory] = useState<string | null>(null); // null = All
  const [limit, setLimit] = useState(STORIES_PER_PAGE);
  const search = useSearch("news"); // searches the stories (the updates column stays as it is)
  const typeSearch = (q: string) => { search.setQuery(q); setLimit(STORIES_PER_PAGE); };

  const chosen = categories.find((c) => c.slug === category); // undefined = All
  const matching = stories.filter((s) => search.matches(s.id) && inOption(s.categorySlug, chosen));
  const shown = matching.slice(0, limit);
  const [big, ...small] = shown;
  // Updates: same topic as the chip (or a sub-topic), and still valid today
  const currentUpdates = updates.filter(
    (u) => inOption(u.topic, chosen) && (today === null || isCurrent(u, today)),
  );
  const categoryName = chosen?.name ?? null;

  const pick = (slug: string | null) => { setCategory(slug); setLimit(STORIES_PER_PAGE); };

  return (
    <>
      <SearchBox value={search.query} onChange={typeSearch} placeholder={searchText.placeholders.news} className="mb-5" />
      <div role="group" aria-label={t.browseLabel} className="flex flex-wrap items-center gap-3 border-y border-line py-[26px]">
        <span className="mr-1.5 font-bold">{t.browse}</span>
        {[{ slug: null, name: t.all }, ...categories].map((c) => {
          const on = c.slug === category;
          return (
            <button
              key={c.name}
              type="button"
              aria-pressed={on}
              onClick={() => pick(c.slug)}
              className={`${chip} ${on ? "border-indigo bg-indigo font-bold text-white shadow-[0_0_0_3px_var(--color-gold)] before:content-['✓_']" : "border-sand text-ink"}`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="mt-4 font-bold text-indigo">
        {t.count(categoryName, shown.length, matching.length, currentUpdates.length)}
      </p>

      {/* Two columns on wider screens: stories (8 parts) | updates (4 parts) */}
      <div className="grid gap-9 pt-7 pb-16 desk:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] desk:gap-12">
        <div>
          <h2 className="mb-6 flex items-center gap-3 text-[32px] desk:text-[40px]">
            {t.fresh}
            <Doodle name="vadapav" className="h-11 w-11 shrink-0" />
          </h2>

          {big && (
            <Link href={`/news/${big.slug}`} className="block">
              <PicturePlaceholder variant={0} className="h-[230px] desk:h-[340px]" />
              <StoryLabels areaName={big.areaName} categoryName={big.categoryName} />
              <h3 className="mb-1.5 text-[26px] desk:text-[32px]">{big.title}</h3>
              <p className="text-grey">{big.description}</p>
              <small className="text-[13px] text-grey">{t.readTime(big.readMinutes)}</small>
            </Link>
          )}

          {small.length > 0 && (
            <div className="mt-8 grid gap-6 desk:grid-cols-2">
              {small.map((s, i) => (
                <Link key={s.slug} href={`/news/${s.slug}`} className="block">
                  <PicturePlaceholder variant={i + 1} className="h-[190px]" />
                  <StoryLabels areaName={s.areaName} categoryName={s.categoryName} />
                  <h3 className="text-[22px]">{s.title}</h3>
                  <small className="text-[13px] text-grey">{t.readTime(s.readMinutes)}</small>
                </Link>
              ))}
            </div>
          )}

          {matching.length === 0 && search.active && <NoSearchResults query={search.query} onClear={search.clear} />}
          {matching.length === 0 && !search.active && (
            <div className="rounded-xl border-2 border-dashed border-line bg-paper px-4 py-10 text-center font-display text-[22px] font-bold text-indigo">
              <Doodle name="chai" className="mx-auto mb-1.5 h-14 w-14" />
              <p>{t.noStories}</p>
            </div>
          )}

          {matching.length > shown.length && (
            <div className="mt-7 text-center">
              <Button variant="outline" onClick={() => setLimit(limit + STORIES_PER_PAGE)}>{t.loadMore}</Button>
            </div>
          )}
        </div>

        <LocalUpdates updates={currentUpdates} today={today} />
      </div>
    </>
  );
}
