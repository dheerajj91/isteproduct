import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlacesBrowser, PlacesBrowserFromUrl, type PlacesBrowserProps } from "@/components/places/PlacesBrowser";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { NextStation } from "@/components/ui/NextStation";
import { Strap } from "@/components/ui/Strap";
import { placesPage as t, submitLink } from "@/content/site";
import { cardLabelOf, toOptions } from "@/lib/categories";
import { getCategories, getNeighbourhoods, getPlaces } from "@/lib/data";

export const metadata: Metadata = { title: "Places · Mumbai Local – मुंबई" };

/*
  PLACES PAGE (design v16, "places" view).
  Fetches everything through the data layer; the badges, filters and cards
  are in src/components/places/.
*/
export default async function PlacesPage() {
  const [places, neighbourhoods, allCategories, badgeCategories] = await Promise.all([
    getPlaces(),
    getNeighbourhoods(),
    getCategories("place"),
    getCategories("place", { childrenOf: "places" }), // one badge per child of "Places"
  ]);
  const props: PlacesBrowserProps = {
    places,
    badges: toOptions(allCategories, badgeCategories),
    cardLabels: Object.fromEntries(allCategories.map((c) => [c.slug, cardLabelOf(allCategories, c.slug)])),
    // Only areas that have places, in map order (south to north)
    areas: neighbourhoods
      .filter((n) => places.some((p) => p.areaSlug === n.slug))
      .map((n) => ({ slug: n.slug, name: n.name })),
  };

  return (
    <>
      <Container className="pt-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      <section>
      <Container className="pt-[72px] pb-20">
        <h1 className="mb-[34px] flex items-center gap-3 text-[32px] desk:text-[40px]">
          {t.title}
          <Doodle name="chai" className="h-11 w-11 shrink-0" />
        </h1>

        {/* The page is built ahead of time. The browser then reads ?area=
            from the address; until then the fallback shows all places. */}
        <Suspense fallback={<PlacesBrowser {...props} />}>
          <PlacesBrowserFromUrl {...props} />
        </Suspense>

        <p className="mt-5.5 text-[13px] text-grey">{t.footnote}</p>
      </Container>
      </section>

      {/* "Spot something?": the design's gold band. The button opens /submit with "Place" chosen. */}
      <section className="bg-gold py-14 text-ink [&_:focus-visible]:outline-ink">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-[420px]">
            <h2 className="text-[36px] text-ink">{t.spot.title}</h2>
            <p>{t.spot.text}</p>
          </div>
          <Button href={`${submitLink.href}?type=place`} variant="dark">{t.spot.button}</Button>
        </Container>
      </section>

      <Strap variant="places" />
      <NextStation label={t.nextStation.label} href={t.nextStation.href} />
    </>
  );
}
