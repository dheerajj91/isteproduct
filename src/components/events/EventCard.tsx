import Link from "next/link";
import { eventsPage as t } from "@/content/site";
import { Card } from "@/components/ui/Card";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { formatEventDate } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { EventActions } from "./EventActions";

type Props = {
  event: EventItem;
  categoryName: string;
  areaName: string;
  /** Changes the placeholder picture's colours so neighbours differ. */
  pictureVariant?: number;
};

/** One event card from the design's Events page (plus a picture area on top). */
export function EventCard({ event, categoryName, areaName, pictureVariant = 0 }: Props) {
  // Design rule: concerts link straight to tickets; everything else to details.
  const ticketsUrl = event.categorySlug === "concerts" ? event.bookingUrl : null;
  const detailHref = `/events/${event.slug}`;

  return (
    <Card variant="event" className="flex flex-col gap-3.5">
      <PicturePlaceholder variant={pictureVariant} className="h-40" src={event.image} alt={event.image ? `Photo: ${event.title}` : ""} sizes="(min-width: 768px) 33vw, 100vw" />
      <em className="self-start rounded bg-gold px-2.5 py-1 text-xs font-bold not-italic">{categoryName}</em>
      <h3 className="text-2xl text-night">
        <Link href={detailHref}>{event.title}</Link>
      </h3>
      <div>
        {formatEventDate(event.eventDate, event.time, ", ")}
        <br />
        {event.venue}, {areaName}
      </div>
      <EventActions event={event} />
      {ticketsUrl ? (
        <a href={ticketsUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-verm-dark">
          {t.bookTickets}
        </a>
      ) : (
        <Link href={detailHref} className="font-bold text-verm-dark">
          {t.viewDetails}
        </Link>
      )}
    </Card>
  );
}
