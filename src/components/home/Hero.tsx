import { brand, home } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { MumbaiMap, type MapStop } from "./MumbaiMap";

/*
  Top of the homepage.
  Phone:  intro, then map, then gossip card (stacked).
  Laptop: intro and gossip card on the left, the big map on the right.
*/
export function Hero({ stops }: { stops: MapStop[] }) {
  return (
    <Container className="grid gap-x-14 gap-y-5 pt-7 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,640px)] lg:grid-rows-[auto_1fr] lg:items-start">
      {/* Intro */}
      <div className="lg:col-start-1 lg:row-start-1">
        <div className="flex items-start gap-1.5">
          <p lang="mr" className="font-marathi text-[clamp(84px,9vw,132px)] leading-[1.05] text-verm">
            {brand.marathiCity}
          </p>
          <Doodle name="star" filled className="h-11 w-11 text-ink" />
        </div>
        <h1 className="mb-1.5 text-[clamp(28px,2.6vw,36px)]">{home.title}</h1>
        <Doodle name="squiggle" className="mb-2 h-6 w-[120px] text-olive" />
        <p className="max-w-[30ch] text-lg leading-normal">
          {brand.tagline} <span lang="mr">{brand.taglineMarathi}</span>
        </p>
        <p className="mt-2.5 text-sm font-semibold text-grey">{home.mapHint}</p>
      </div>

      {/* Map */}
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <MumbaiMap stops={stops} />
      </div>

      {/* Gossip blast: static for now, rotating + "Where am I?" later */}
      <Card variant="poster" as="div" className="-rotate-[.5deg] lg:col-start-1 lg:row-start-2">
        <p className="flex items-center gap-2.5 text-xs font-bold tracking-[.14em] text-verm-dark">
          <Doodle name="star" filled className="h-7 w-7 text-ink" />
          {home.gossip.kicker}
        </p>
        <p className="mt-2 mb-3.5 font-display text-[clamp(18px,2vw,24px)] leading-[1.25] font-bold text-indigo">
          {home.gossip.text}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" title="Coming soon">{home.gossip.showOnMap}</Button>
          <Button size="sm" title="Coming soon">{home.gossip.whereAmI}</Button>
        </div>
      </Card>
    </Container>
  );
}
