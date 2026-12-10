import type { Metadata } from "next";
import Link from "next/link";
import type { Update } from "@/components/news/LocalUpdates";
import { NewsBrowser } from "@/components/news/NewsBrowser";
import type { Story } from "@/components/news/StoryParts";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { NextStation } from "@/components/ui/NextStation";
import { Strap } from "@/components/ui/Strap";
import { newsPage as t } from "@/content/site";
import { toOptions } from "@/lib/categories";
import { getAlerts, getCategories, getNeighbourhoods, getNews } from "@/lib/data";

export const metadata: Metadata = { title: "News · Mumbai Local – मुंबई" };

/*
  NEWS PAGE (design v16, "news" view).
  Stories come from getNews(), the "Local updates" column from getAlerts().
  The chips, stories and updates are in src/components/news/.
*/
export default async function NewsPage() {
  const [news, alerts, categories, chipCategories, neighbourhoods] = await Promise.all([
    getNews(),
    getAlerts(),
    getCategories("news"),
    getCategories("news", { childrenOf: "news" }), // the chips: children of "News"
    getNeighbourhoods(),
  ]);
  const nameOf = (list: { slug: string; name: string }[], slug: string | null, fallback = "") =>
    list.find((x) => x.slug === slug)?.name ?? fallback;
  const chips = toOptions(categories, chipCategories);

  const stories: Story[] = news.map((n) => ({
    id: n.id,
    slug: n.slug,
    title: n.title,
    description: n.description,
    categorySlug: n.categorySlug,
    categoryName: nameOf(categories, n.categorySlug, n.categorySlug),
    areaName: nameOf(neighbourhoods, n.areaSlug, n.areaSlug),
    readMinutes: n.readMinutes,
    image: n.image,
  }));
  const updates: Update[] = alerts.map((a) => ({
    ...a,
    areaName: nameOf(neighbourhoods, a.areaSlug, t.updates.wholeCity),
    topicName: nameOf(categories, a.topic, a.topic),
  }));

  return (
    <>
      <Container className="pt-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      <section aria-labelledby="news-title">
        <Container className="pt-2">
          <h1 id="news-title" className="mb-5 flex items-center gap-3 text-[32px] desk:text-[40px]">
            {t.title}
            <Doodle name="vadapav" className="h-11 w-11 shrink-0" />
          </h1>
          <NewsBrowser stories={stories} updates={updates} categories={chips} />
        </Container>
      </section>

      <Strap variant="news" />
      <NextStation label={t.nextStation.label} href={t.nextStation.href} />
    </>
  );
}
