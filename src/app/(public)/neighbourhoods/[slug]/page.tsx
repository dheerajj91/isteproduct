import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryCard, type Story } from "@/components/news/StoryParts";
import { AreaEvents } from "@/components/neighbourhoods/AreaEvents";
import { PlaceCard } from "@/components/places/PlaceCard";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { neighbourhoodPage as t } from "@/content/site";
import { cardsInGroup, Group, GroupedGrid, inGroup } from "@/components/neighbourhoods/GroupedGrid";
import { cardLabelOf, groupByOption, toOptions } from "@/lib/categories";
import { getCategories, getEvents, getNeighbourhood, getNeighbourhoods, getNews, getPlaces } from "@/lib/data";
import { staticSlugs } from "@/lib/static-params";

/*
  NEIGHBOURHOOD PAGE: /neighbourhoods/<slug>, e.g. /neighbourhoods/bandra (PRD R4)
  The design has no such page, so it reuses the design's pieces: the place
  cards, the indigo events band with event cards, and the story cards.
  Everything comes from the data layer, grouped by category.
*/

/** Build one page per neighbourhood ahead of time (the 8 map stops). */
/**
 * Items published after the last deploy have no ready-made page, so their page is
 * built on the first visit. "false" allows that (the header reads the web address,
 * which is only known at that moment). Without it, a new item showed an error 500.
 */
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs(await getNeighbourhoods());
}

export async function generateMetadata({ params }: PageProps<"/neighbourhoods/[slug]">): Promise<Metadata> {
  const area = await getNeighbourhood((await params).slug);
  return { title: area ? `${area.name} · Mumbai Local – मुंबई` : "Area not found · Mumbai Local" };
}

const sectionTitle = "mb-6 flex items-center gap-3 text-[32px] desk:text-[40px]";
const groupTitle = "mb-4 text-xl";
const moreLink = "inline-flex min-h-11 items-center font-bold underline underline-offset-4";

export default async function NeighbourhoodPage({ params }: PageProps<"/neighbourhoods/[slug]">) {
  const { slug } = await params;
  const area = await getNeighbourhood(slug);
  if (!area) notFound(); // shows the standard "page not found"

  const [places, events, news, categories, placeTypes, eventTypes, newsTypes] = await Promise.all([
    getPlaces({ area: slug }),
    getEvents({ area: slug }),
    getNews({ area: slug }),
    getCategories(),
    getCategories("place", { childrenOf: "places" }),
    getCategories("event", { childrenOf: "events" }),
    getCategories("news", { childrenOf: "news" }),
  ]);

  // Group each list by its top categories (Cafes, Concerts, Local news …)
  const placeGroups = groupByOption(places, toOptions(categories, placeTypes));
  const eventGroups = groupByOption(events, toOptions(categories, eventTypes));
  const newsGroups = groupByOption(news, toOptions(categories, newsTypes));
  const story = (n: (typeof news)[number]): Story => ({
    id: n.id,
    slug: n.slug,
    title: n.title,
    description: n.description,
    categorySlug: n.categorySlug,
    categoryName: categories.find((c) => c.slug === n.categorySlug)?.name ?? n.categorySlug,
    areaName: area.name,
    readMinutes: n.readMinutes,
    image: n.image,
  });

  return (
    <>
      <Container className="pt-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      {/* The area: like the map's station ticket, but big */}
      <Container className="pt-8 pb-12 desk:pt-12">
        <small className="block text-xs font-bold tracking-[.12em] text-grey uppercase">{area.region}</small>
        <h1 className="text-[40px] leading-tight desk:text-[56px]">{area.name}</h1>
        <span lang="mr" className="block font-marathi text-2xl text-verm-dark">{area.nameMarathi}</span>
        <p className="mt-4 max-w-2xl text-lg">{area.description}</p>
      </Container>

      {/* Places */}
      <section aria-labelledby="area-places">
        <Container className="pb-16">
          <h2 id="area-places" className={sectionTitle}>
            {t.places(area.name)}
            <Doodle name="chai" className="h-11 w-11 shrink-0" />
          </h2>
          {placeGroups.length === 0 && (
            <p className="font-bold">
              {t.noPlaces}{" "}
              <Link href={`/submit?type=place&area=${area.slug}`} className="text-verm-dark underline underline-offset-4">{t.tellUs}</Link>
            </p>
          )}
          <GroupedGrid columns={4}>
            {placeGroups.map((g) => (
              <Group key={g.slug} columns={4} count={g.items.length} className="mb-10">
                <h3 className={`${groupTitle} ${inGroup}`}>{g.name}</h3>
                <ul className={`grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6 ${cardsInGroup}`}>
                  {g.items.map((p, i) => (
                    <PlaceCard key={p.id} place={p} areaName={area.name} categoryLabel={cardLabelOf(categories, p.categorySlug)} pictureVariant={i} />
                  ))}
                </ul>
              </Group>
            ))}
          </GroupedGrid>
          {places.length > 0 && (
            <Link href={`/places?area=${area.slug}`} className={`${moreLink} text-verm-dark`}>{t.allPlaces}</Link>
          )}
        </Container>
      </section>

      {/* Upcoming events, on the indigo band like the Events page */}
      <section aria-labelledby="area-events" className="bg-indigo py-[72px] text-cream [&_:focus-visible]:outline-cream">
        <Container>
          <h2 id="area-events" className={`${sectionTitle} text-cream`}>
            {t.events(area.name)}
            <Doodle name="auto" className="h-12 w-16 text-cream" />
          </h2>
          <AreaEvents groups={eventGroups} areaName={area.name} />
          {events.length > 0 && (
            <Link href={`/events?area=${area.slug}`} className={`${moreLink} mt-8 text-cream`}>{t.allEvents}</Link>
          )}
        </Container>
      </section>

      {/* News */}
      <section aria-labelledby="area-news">
        <Container className="py-16">
          <h2 id="area-news" className={sectionTitle}>
            {t.news(area.name)}
            <Doodle name="vadapav" className="h-11 w-11 shrink-0" />
          </h2>
          {newsGroups.length === 0 && <p className="font-bold">{t.noNews}</p>}
          <GroupedGrid columns={3}>
            {newsGroups.map((g) => (
              <Group key={g.slug} columns={3} count={g.items.length} className="mb-10 last:mb-0">
                <h3 className={`${groupTitle} ${inGroup}`}>{g.name}</h3>
                <div className={`grid gap-6 desk:grid-cols-3 ${cardsInGroup}`}>
                  {g.items.map((n, i) => <StoryCard key={n.id} story={story(n)} pictureVariant={i} />)}
                </div>
              </Group>
            ))}
          </GroupedGrid>
        </Container>
      </section>
    </>
  );
}
