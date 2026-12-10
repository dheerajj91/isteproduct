import Link from "next/link";
import { SaveButton } from "@/components/mylocal/SaveButton";
import { StampButton } from "@/components/passport/StampButton";
import { Card } from "@/components/ui/Card";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import type { Place } from "@/lib/types";
import { LateNote, PlaceTags } from "./PlaceTags";

/** categoryLabel = the category's short card label, e.g. "Cafe" (from the category data). */
type Props = { place: Place; areaName: string; categoryLabel: string; pictureVariant?: number };

/** One place card from the design's Places page (plus a picture area on top). */
export function PlaceCard({ place, areaName, categoryLabel, pictureVariant = 0 }: Props) {
  return (
    <Card variant="place" as="li" className="flex flex-col gap-2">
      <PicturePlaceholder variant={pictureVariant} className="mb-1.5 h-40" src={place.image} alt={place.image ? `Photo: ${place.title}` : ""} sizes="(min-width: 768px) 33vw, 100vw" />
      {/* Heart: save to My Local (top-right corner, over the picture) */}
      <SaveButton placeId={place.id} placeName={place.title} className="absolute top-3 right-3 z-10" />
      <span className="text-xs font-bold text-olive-dark">
        {categoryLabel.toUpperCase()} · {areaName}
      </span>
      <h3 className="text-[22px]">
        <Link href={`/places/${place.slug}`} className="hover:underline">{place.title}</Link>
      </h3>
      <p className="text-[15px] text-grey">{place.description}</p>
      <PlaceTags place={place} />
      {place.openLateNote && <LateNote note={place.openLateNote} />}
      {/* "I've been here": passport stamp (sits at the bottom of the card) */}
      <StampButton placeId={place.id} placeName={place.title} areaSlug={place.areaSlug} />
    </Card>
  );
}
