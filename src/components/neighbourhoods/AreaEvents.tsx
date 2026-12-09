"use client";
// Runs in the browser because it needs today's date to hide past events.

import { EventCard } from "@/components/events/EventCard";
import { neighbourhoodPage as t } from "@/content/site";
import { useToday } from "@/lib/browser-store";
import { isExpired } from "@/lib/events";
import type { EventItem } from "@/lib/types";
import { cardsInGroup, Group as GroupBox, GroupedGrid, inGroup } from "./GroupedGrid";

type Group = { slug: string; name: string; items: EventItem[] };

/** One neighbourhood's upcoming events, grouped by category (e.g. "Concerts"). */
export function AreaEvents({ groups, areaName }: { groups: Group[]; areaName: string }) {
  const today = useToday(); // null until the page is running in the browser
  const upcoming = groups
    .map((g) => ({ ...g, items: g.items.filter((e) => today === null || !isExpired(e, today)) }))
    .filter((g) => g.items.length > 0);

  if (upcoming.length === 0) return <p className="font-bold">{t.noEvents}</p>;

  return (
    <GroupedGrid columns={3}>
      {upcoming.map((g) => (
        <GroupBox key={g.slug} columns={3} count={g.items.length} className="mb-10 last:mb-0">
          <h3 className={`mb-4 text-xl text-cream ${inGroup}`}>{g.name}</h3>
          <div className={`grid gap-6 desk:grid-cols-3 ${cardsInGroup}`}>
            {g.items.map((e, i) => (
              <EventCard key={e.id} event={e} categoryName={g.name} areaName={areaName} pictureVariant={i} />
            ))}
          </div>
        </GroupBox>
      ))}
    </GroupedGrid>
  );
}
