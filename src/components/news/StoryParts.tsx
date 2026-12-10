/** Small pieces shared by the News page, neighbourhood pages and the homepage's "Fresh from the city". */
import Link from "next/link";
import { newsPage as t } from "@/content/site";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";

/** A news story with its area and category names already looked up. */
export type Story = {
  id: string;
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  areaName: string;
  readMinutes: number;
  image: string | null; // photo from the CMS, or null for the drawn scene
};

/** The gold category pill, e.g. "Community stories". */
export function CategoryPill({ name }: { name: string }) {
  return (
    <span className="ml-1.5 inline-block rounded-full bg-gold px-2 py-px text-[11px] font-bold tracking-[.02em] text-ink">
      {name}
    </span>
  );
}

/** "Colaba [New openings]" line above a story title. */
export function StoryLabels({ areaName, categoryName }: { areaName: string; categoryName: string }) {
  return (
    <span className="mt-3.5 mb-1 block text-xs font-bold text-olive-dark">
      {areaName}
      <CategoryPill name={categoryName} />
    </span>
  );
}

/** The small story card: picture, labels, title and read time (the News page's smaller cards). */
export function StoryCard({ story, pictureVariant = 0 }: { story: Story; pictureVariant?: number }) {
  return (
    <Link href={`/news/${story.slug}`} className="block">
      <PicturePlaceholder variant={pictureVariant} className="h-[190px]" src={story.image} alt={story.image ? `Photo: ${story.title}` : ""} sizes="(min-width: 768px) 33vw, 100vw" />
      <StoryLabels areaName={story.areaName} categoryName={story.categoryName} />
      <h3 className="text-[22px]">{story.title}</h3>
      <small className="text-[13px] text-grey">{t.readTime(story.readMinutes)}</small>
    </Link>
  );
}
