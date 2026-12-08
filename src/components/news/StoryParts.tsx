/** Small pieces shared by the News page and the homepage's "Fresh from the city". */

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
