import Link from "next/link";
import { home } from "@/content/site";
import { Container } from "@/components/ui/Container";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** A news story with its area and category names already looked up. */
export type StoryCard = {
  slug: string;
  title: string;
  description: string;
  areaName: string;
  categoryName: string;
};

function Labels({ story }: { story: StoryCard }) {
  return (
    <span className="mt-3.5 mb-1 block text-xs font-bold text-olive-dark">
      {story.areaName}
      <span className="ml-1.5 inline-block rounded-full bg-gold px-2 py-px text-[11px] tracking-[.02em] text-ink">
        {story.categoryName}
      </span>
    </span>
  );
}

/** "Fresh from the city": one big story and two small ones. */
export function FreshFromCity({ stories }: { stories: StoryCard[] }) {
  const [big, ...small] = stories;
  if (!big) return null;
  return (
    <section aria-labelledby="fresh-heading">
      <Container className="pt-14 pb-[72px]">
        <SectionHeading id="fresh-heading" title={home.fresh.title} link={{ label: home.fresh.link, href: "/news" }} />
        <div className="grid gap-7 md:grid-cols-[2fr_1fr]">
          {/* Article pages come later; for now every story links to /news */}
          <Link href="/news" className="block">
            <PicturePlaceholder variant={0} className="h-[230px] md:h-[340px]" />
            <Labels story={big} />
            <h3 className="mb-1.5 text-[26px] md:text-[32px]">{big.title}</h3>
            <p className="text-grey">{big.description}</p>
          </Link>
          <div className="grid content-start gap-6">
            {small.slice(0, 2).map((story, i) => (
              <Link key={story.slug} href="/news" className="block">
                <PicturePlaceholder variant={i + 1} className="h-[150px]" />
                <Labels story={story} />
                <h3 className="text-xl">{story.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
