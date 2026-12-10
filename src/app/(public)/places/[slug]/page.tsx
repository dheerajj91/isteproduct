import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/mylocal/SaveButton";
import { StampButton } from "@/components/passport/StampButton";
import { LateNote, PlaceTags } from "@/components/places/PlaceTags";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { ShareButtons } from "@/components/ui/ShareButtons";
import { Strap } from "@/components/ui/Strap";
import { placesPage as t } from "@/content/site";
import { cardLabelOf } from "@/lib/categories";
import { getCategories, getNeighbourhood, getPlace, getPlaces } from "@/lib/data";
import { getDirectionsUrl } from "@/lib/directions";
import { staticSlugs } from "@/lib/static-params";

/*
  PLACE DETAIL PAGE: /places/<slug>, e.g. /places/mill-chimney-coffee
  The design has no detail page, so this reuses its pieces: the paper
  place card, the tags, the "Sample listing" badge and the heart.
*/

/** Build one page per place ahead of time. */
/**
 * Items published after the last deploy have no ready-made page, so their page is
 * built on the first visit. "false" allows that (the header reads the web address,
 * which is only known at that moment). Without it, a new item showed an error 500.
 */
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs(await getPlaces());
}

export async function generateMetadata({ params }: PageProps<"/places/[slug]">): Promise<Metadata> {
  const place = await getPlace((await params).slug);
  return { title: place ? `${place.title} · Mumbai Local – मुंबई` : "Place not found · Mumbai Local" };
}

export default async function PlaceDetailPage({ params }: PageProps<"/places/[slug]">) {
  const { slug } = await params;
  const place = await getPlace(slug);
  if (!place) notFound(); // shows the standard "page not found"

  const [area, categories] = await Promise.all([getNeighbourhood(place.areaSlug), getCategories("place")]);
  const directionsUrl = getDirectionsUrl(place); // null = no button
  // Details the editors haven't filled in yet are left out.
  const facts = (
    [
      [t.detail.category, categories.find((c) => c.slug === place.categorySlug)?.name ?? place.categorySlug],
      [t.detail.area, area?.name ?? place.areaSlug],
      [t.detail.address, place.address],
      [t.detail.price, place.priceRange],
      [t.detail.noise, place.noise],
    ] as [string, string | null][]
  ).filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <>
      <Container className="pt-3">
        <Link href="/places" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.detail.back}
        </Link>
      </Container>

      <Container className="py-12 desk:py-[72px]">
        <Card variant="place" as="article" className="mx-auto flex max-w-3xl flex-col gap-3 p-6! rotate-0! hover:translate-y-0! hover:animate-none sm:p-7!">
          <PicturePlaceholder variant={1} className="mb-1.5 h-52 md:h-72" src={place.image} alt={place.image ? `Photo: ${place.title}` : ""} sizes="(min-width: 768px) 768px, 100vw" priority />
          <SaveButton placeId={place.id} placeName={place.title} className="absolute top-4 right-4 z-10" />
          <span className="text-xs font-bold text-olive-dark">
            {cardLabelOf(categories, place.categorySlug).toUpperCase()} · {area?.name}
          </span>
          <h1 className="text-[32px] md:text-[40px]">{place.title}</h1>
          <ShareButtons title={place.title} />
          <p className="text-lg">{place.description}</p>

          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label} className="border-t border-line pt-2">
                <dt className="text-xs font-bold tracking-[.08em] text-olive-dark uppercase">{label}</dt>
                <dd className="font-medium first-letter:uppercase">{value}</dd>
              </div>
            ))}
          </dl>

          <PlaceTags place={place} />
          {place.openLateNote && <LateNote note={place.openLateNote} />}
          {/* Only shown when the place has a checked Google Maps link (see lib/directions.ts) */}
          {directionsUrl && (
            <Button href={directionsUrl} variant="outline" size="sm" ariaLabel={t.detail.directionsLabel(place.title)} className="self-start">
              {t.detail.directions}
            </Button>
          )}
          {place.body && place.body !== place.description && <p className="whitespace-pre-line text-grey">{place.body}</p>}
          <StampButton placeId={place.id} placeName={place.title} areaSlug={place.areaSlug} />
        </Card>
        <p className="mx-auto mt-5.5 max-w-3xl text-[13px] text-grey">{t.footnote}</p>
      </Container>

      <Strap variant="places" />
    </>
  );
}
