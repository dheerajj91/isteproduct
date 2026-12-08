import Link from "next/link";
import type { ReactNode } from "react";
import { home } from "@/content/site";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Doodle, type DoodleName } from "@/components/ui/Doodle";

export type CardItem = { title: string; detail: string };

const linkStyle = "self-start text-base font-bold text-verm-dark underline underline-offset-4 cursor-pointer";

/** One of the four taped cards. */
function ExploreCard({ kicker, title, doodle, href, children, footer }: {
  kicker: string; title: string; doodle: DoodleName; href?: string; children: ReactNode; footer: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-2.5">
      <span className="text-xs font-bold text-olive-dark">{kicker}</span>
      <Doodle name={doodle} className="absolute top-4 right-4 h-[60px] w-[60px] rotate-[1.5deg] text-ink" />
      <h2 className="pr-16 text-[28px]">{href ? <Link href={href}>{title}</Link> : title}</h2>
      <ul className="grid flex-1 gap-2">{children}</ul>
      {footer}
    </Card>
  );
}

function Item({ title, detail }: { title: string; detail?: string }) {
  return (
    <li className="border-t border-line pt-2 font-medium">
      {title}
      {detail && <small className="block text-[13px] text-grey">{detail}</small>}
    </li>
  );
}

export function ExploreCards({ events, places }: { events: CardItem[]; places: CardItem[] }) {
  const c = home.cards;
  return (
    <section aria-label="Explore Mumbai Local">
      <Container className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 pt-6 pb-14">
        <ExploreCard kicker={c.events.kicker} title={c.events.title} doodle="taxi" href="/events"
          footer={<Link href="/events" className={linkStyle}>{c.events.link}</Link>}>
          {events.map((e) => <Item key={e.title} {...e} />)}
        </ExploreCard>

        <ExploreCard kicker={c.places.kicker} title={c.places.title} doodle="chai" href="/places"
          footer={<Link href="/places" className={linkStyle}>{c.places.link}</Link>}>
          {places.map((p) => <Item key={p.title} {...p} />)}
        </ExploreCard>

        <ExploreCard kicker={c.poll.kicker} title={c.poll.title} doodle="vadapav"
          footer={<a href="#poll" className={linkStyle}>{c.poll.link}</a>}>
          <Item title={home.poll.question} />
        </ExploreCard>

        <ExploreCard kicker={c.plan.kicker} title={c.plan.title} doodle="auto"
          footer={<button type="button" title="Coming soon" className={linkStyle}>{c.plan.link}</button>}>
          <Item title={c.plan.text} />
        </ExploreCard>
      </Container>
    </section>
  );
}
