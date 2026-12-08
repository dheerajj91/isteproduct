import type { Category } from "@/lib/types";

/*
  CATEGORY HELPERS (PRD R5: nested categories).
  Pages get the categories from getCategories() and turn them into
  "options" for their badges/chips/dropdowns with toOptions().
*/

/** One badge/chip/dropdown choice. */
export type CategoryOption = {
  slug: string;
  name: string; // short name if the category has one ("Pet-friendly")
  tagline?: string;
  /** This category's slug plus all its sub-categories' slugs.
      Picking "Cafes" also shows items in any sub-category of Cafes. */
  slugs: string[];
};

/** The slug of a category and of every category below it (children, grandchildren …). */
export function familySlugs(all: Category[], category: Category): string[] {
  const kids = all.filter((c) => c.parentId === category.id);
  return [category.slug, ...kids.flatMap((k) => familySlugs(all, k))];
}

/** Turn categories into options. all = every category of that type (to find sub-categories). */
export function toOptions(all: Category[], list: Category[]): CategoryOption[] {
  return list.map((c) => ({
    slug: c.slug,
    name: c.shortName ?? c.name,
    tagline: c.tagline,
    slugs: familySlugs(all, c),
  }));
}

/** Is this item in the chosen option? (no option = everything) */
export function inOption(categorySlug: string, option: CategoryOption | undefined | null) {
  return !option || option.slugs.includes(categorySlug);
}

/** Sort items into groups, one per option, in the options' order.
    Empty groups are left out. Used by the neighbourhood pages. */
export function groupByOption<T extends { categorySlug: string }>(items: T[], options: CategoryOption[]) {
  return options
    .map((o) => ({ slug: o.slug, name: o.name, items: items.filter((i) => o.slugs.includes(i.categorySlug)) }))
    .filter((g) => g.items.length > 0);
}

/** The label for a card, e.g. "Cafe": the category's cardLabel, else its name. */
export function cardLabelOf(all: Category[], slug: string) {
  const c = all.find((x) => x.slug === slug);
  return c?.cardLabel ?? c?.shortName ?? c?.name ?? slug;
}
