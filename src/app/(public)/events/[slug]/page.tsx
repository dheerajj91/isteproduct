import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventActions } from "@/components/events/EventActions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { ShareButtons } from "@/components/ui/ShareButtons";
import { Strap } from "@/components/ui/Strap";
import { eventsPage as t } from "@/content/site";
import { getCategories, getEvent, getEvents, getNeighbourhood } from "@/lib/data";
import { staticSlugs } from "@/lib/static-params";
import { getDirectionsUrl } from "@/lib/directions";
import { formatLongDate, formatTime } from "@/lib/format";

/*
  EVENT DETAIL PAGE: /events/<slug>, e.g. /events/sea-wall-sunset-sessions
  The design has no detail page, so this reuses its pieces: the indigo
  Events section, the cream event card, the gold tag and the design's buttons.
*/

/** Build one page per event ahead of time (fast, works offline-ish). */
/**
 * Items published after the last deploy have no ready-made page, so their page is
 * built on the first visit. "false" allows that (the header reads the web address,
 * which is only known at that moment). Without it, a new item showed an error 500.
 */
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs(await getEvents());
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return { title: event ? `${event.title} · Mumbai Local – मुंबई` : "Event not found · Mumbai Local" };
}

export default async function EventDetailPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound(); // shows the standard "page not found"

  const [area, categories] = await Promise.all([getNeighbourhood(event.areaSlug), getCategories("event")]);
  const areaName = area?.name ?? event.areaSlug;
  const categoryName = categories.find((c) => c.slug === event.categorySlug)?.name ?? event.categorySlug;

  const directionsUrl = getDirectionsUrl(event); // null = no button
  // Details the editors haven't filled in are left out.
  const facts = (
    [
      [t.detail.date, formatLongDate(event.eventDate)],
      [t.detail.time, formatTime(event.time)],
      [t.detail.venue, event.venue],
      [t.detail.address, event.address],
      [t.detail.area, areaName],
    ] as [string, string | null][]
  ).filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <>
      <Container className="pt-3">
        <Link href="/events" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.detail.back}
        </Link>
      </Container>

      <section className="bg-indigo py-12 text-cream md:py-[72px] [&_:focus-visible]:outline-cream">
        <Container>
          <Card variant="event" as="article" className="mx-auto flex max-w-3xl flex-col gap-4 rotate-0! hover:translate-y-0! hover:animate-none">
            <PicturePlaceholder variant={1} className="h-52 md:h-72" src={event.image} alt={event.image ? `Photo: ${event.title}` : ""} sizes="(min-width: 768px) 768px, 100vw" priority />
            <em className="self-start rounded bg-gold px-2.5 py-1 text-xs font-bold not-italic">{categoryName}</em>
            <h1 className="text-[32px] text-night md:text-[40px]">{event.title}</h1>
            <ShareButtons title={event.title} className="-mt-1" />

            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className="border-t border-line pt-2">
                  <dt className="text-xs font-bold tracking-[.08em] text-olive-dark uppercase">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            {/* Only shown when the event (or its venue) has a checked Google Maps link (see lib/directions.ts) */}
            {directionsUrl && (
              <Button href={directionsUrl} variant="outline" size="sm" ariaLabel={t.detail.directionsLabel(event.venue || event.title)} className="self-start">
                {t.detail.directions}
              </Button>
            )}

            <p className="text-lg">{event.description}</p>
            {event.body && event.body !== event.description && <p className="whitespace-pre-line text-grey">{event.body}</p>}

            {/* Booking link: opens the organiser's site in a new tab */}
            {event.bookingUrl ? (
              <Button href={event.bookingUrl} className="self-start">{t.bookTickets}</Button>
            ) : (
              <p className="font-bold">{t.detail.noBooking}</p>
            )}

            <EventActions event={event} />
          </Card>

        </Container>
      </section>

      <Strap variant="events" />
    </>
  );
}
