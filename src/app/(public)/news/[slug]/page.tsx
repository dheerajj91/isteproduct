import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryLabels } from "@/components/news/StoryParts";
import { Container } from "@/components/ui/Container";
import { Markdown } from "@/components/ui/Markdown";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { ShareButtons } from "@/components/ui/ShareButtons";
import { Strap } from "@/components/ui/Strap";
import { newsPage as t } from "@/content/site";
import { getCategories, getNeighbourhood, getNews, getNewsItem } from "@/lib/data";
import { staticSlugs } from "@/lib/static-params";
import { formatLongDate } from "@/lib/format";

/*
  STORY PAGE: /news/<slug>, e.g. /news/marine-drive-at-7pm
  The design has no article page, so this reuses its pieces: the big
  story picture, the area + category label and the design's headings.
*/

/** Build one page per story ahead of time. */
/**
 * Items published after the last deploy have no ready-made page, so their page is
 * built on the first visit. "false" allows that (the header reads the web address,
 * which is only known at that moment). Without it, a new item showed an error 500.
 */
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs(await getNews());
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const story = await getNewsItem((await params).slug);
  return { title: story ? `${story.title} · Mumbai Local – मुंबई` : "Story not found · Mumbai Local" };
}

export default async function StoryPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const story = await getNewsItem(slug);
  if (!story) notFound(); // shows the standard "page not found"

  const [area, categories] = await Promise.all([getNeighbourhood(story.areaSlug), getCategories("news")]);
  const areaName = area?.name ?? story.areaSlug;
  const categoryName = categories.find((c) => c.slug === story.categorySlug)?.name ?? story.categorySlug;
  const facts = [
    [t.detail.published, formatLongDate(story.publishedAt)],
    [t.detail.area, areaName],
    [t.detail.category, categoryName],
    [t.detail.readTime, t.readTime(story.readMinutes)],
  ];

  return (
    <>
      <Container className="pt-3">
        <Link href="/news" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.detail.back}
        </Link>
      </Container>

      <Container className="pt-6 pb-16">
        <article className="mx-auto max-w-3xl">
          <PicturePlaceholder variant={0} className="h-[230px] desk:h-[340px]" src={story.image} alt={story.image ? `Photo: ${story.title}` : ""} sizes="(min-width: 1024px) 900px, 100vw" priority />
          <StoryLabels areaName={areaName} categoryName={categoryName} />
          <h1 className="mb-2 text-[32px] desk:text-[40px]">{story.title}</h1>
          <ShareButtons title={story.title} className="mb-4" />
          <p className="mb-5 text-lg text-grey">{story.description}</p>

          <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="border-t border-line pt-2">
                <dt className="text-xs font-bold tracking-[.08em] text-olive-dark uppercase">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {/* The story text is Markdown from the CMS, rendered safely (no HTML). */}
          <Markdown text={story.body} className="text-lg" />
        </article>
      </Container>

      <Strap variant="news" />
    </>
  );
}
