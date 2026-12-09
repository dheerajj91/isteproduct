import { AlertBar } from "@/components/home/AlertBar";
import { ExploreCards } from "@/components/home/ExploreCards";
import { FreshFromCity } from "@/components/home/FreshFromCity";
import { Hero } from "@/components/home/Hero";
import type { MapStop } from "@/components/home/MumbaiMap";
import { PollSection } from "@/components/home/PollSection";
import { Strap } from "@/components/ui/Strap";
import { getAlerts, getCategories, getEvents, getNeighbourhoods, getNews, getPlaces, getPolls } from "@/lib/data";
import { formatEventDate } from "@/lib/format";

/*
  HOMEPAGE (design v16).
  This file only fetches content (through the data layer) and arranges
  the sections. Each section lives in src/components/home/.
*/
export default async function HomePage() {
  const [neighbourhoods, events, places, news, categories, alerts, polls] = await Promise.all([
    getNeighbourhoods(),
    getEvents(),
    getPlaces(),
    getNews(),
    getCategories(),
    getAlerts(),
    getPolls(),
  ]);

  // Small lookups: slug -> readable name
  const areaName = (slug: string) => neighbourhoods.find((n) => n.slug === slug)?.name ?? slug;
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

  // Each map stop + its top place and next event, for the ticket
  const stops: MapStop[] = neighbourhoods.map((n) => {
    const place = places.find((p) => p.areaSlug === n.slug);
    const event = events.find((e) => e.areaSlug === n.slug);
    return {
      ...n,
      topPlace: place ? { id: place.id, title: place.title, description: place.description } : null,
      nextEvent: event ? `${event.title}, ${formatEventDate(event.eventDate, event.time)}` : null,
    };
  });

  return (
    <>
      <AlertBar alerts={alerts} />
      <Hero stops={stops} />
      <Strap />
      <ExploreCards
        events={events.slice(0, 2).map((e) => ({
          title: e.title,
          detail: `${formatEventDate(e.eventDate, e.time)} · ${areaName(e.areaSlug)}`,
        }))}
        places={places.slice(0, 2).map((p) => ({ title: p.title, detail: areaName(p.areaSlug), placeId: p.id }))}
        polls={polls}
      />
      <PollSection polls={polls} />
      <FreshFromCity
        stories={news.slice(0, 3).map((n) => ({
          slug: n.slug,
          title: n.title,
          description: n.description,
          areaName: areaName(n.areaSlug),
          categoryName: categoryName(n.categorySlug),
        }))}
      />
    </>
  );
}
