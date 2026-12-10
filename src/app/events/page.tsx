import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EventsBrowser, EventsBrowserFromUrl, type EventsBrowserProps } from "@/components/events/EventsBrowser";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { NextStation } from "@/components/ui/NextStation";
import { Strap } from "@/components/ui/Strap";
import { calendarPage, eventsPage as t } from "@/content/site";
import { toOptions } from "@/lib/categories";
import { getCategories, getEvents, getNeighbourhoods } from "@/lib/data";

export const metadata: Metadata = { title: "Events · Mumbai Local – मुंबई" };

/*
  EVENTS PAGE (design v16, "events" view).
  Fetches everything through the data layer; the filters and cards are in
  src/components/events/.
*/
export default async function EventsPage() {
  const [events, allCategories, typeCategories, neighbourhoods] = await Promise.all([
    getEvents(),
    getCategories("event"),
    getCategories("event", { childrenOf: "events" }), // the "Type" choices
    getNeighbourhoods(),
  ]);

  // Only offer filter options that have events (like the design).
  const props: EventsBrowserProps = {
    events,
    types: toOptions(allCategories, typeCategories).filter((o) =>
      events.some((e) => o.slugs.includes(e.categorySlug)),
    ),
    areas: neighbourhoods
      .filter((n) => events.some((e) => e.areaSlug === n.slug))
      .map((n) => ({ slug: n.slug, name: n.name })),
  };

  return (
    <>
      <Container className="pt-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      <section className="bg-indigo py-[72px] text-cream [&_:focus-visible]:outline-cream">
        <Container>
          {/* Title, with "Calendar view →" on the right (design v29) */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h1 className="flex items-center gap-3 text-[32px] text-cream md:text-[40px]">
              {t.title}
              <Doodle name="auto" className="h-12 w-16 text-cream" />
            </h1>
            <Link href="/calendar" className="inline-flex min-h-11 items-center font-bold text-cream underline underline-offset-4">
              {calendarPage.link}
            </Link>
          </div>

          {/* The page is built ahead of time. The browser then reads ?area=
              from the address; until then the fallback shows all events. */}
          <Suspense fallback={<EventsBrowser {...props} />}>
            <EventsBrowserFromUrl {...props} />
          </Suspense>

          <p className="mt-5.5 text-[13px] text-cream/80">{t.note}</p>
        </Container>
      </section>

      <Strap variant="events" />
      <NextStation label={t.nextStation.label} href={t.nextStation.href} />
    </>
  );
}
