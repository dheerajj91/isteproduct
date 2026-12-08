import { inOption, type CategoryOption } from "@/lib/categories";
import type { Place } from "@/lib/types";

/*
  Places page rules (same as the design's filters).
*/

/** The filter chips. A place must pass every chip that's switched on. */
export const PLACE_FILTERS = {
  free: (p: Place) => p.priceRange === "Free",
  u200: (p: Place) => p.priceRange === "Free" || p.priceRange === "Under ₹200",
  late: (p: Place) => p.openLateNote !== null,
  wifi: (p: Place) => p.wifi,
  plugs: (p: Place) => p.plugs,
  quiet: (p: Place) => p.noise === "quiet",
  pet: (p: Place) => p.petFriendly,
  step: (p: Place) => p.stepFree,
};
export type PlaceFilter = keyof typeof PLACE_FILTERS;

/** Is this place in the badge's category (or one of its sub-categories)?
    No badge = "All places". Like the design, "Pet-friendly" also includes
    any place that welcomes pets. */
export function inCategory(p: Place, badge: CategoryOption | undefined) {
  return inOption(p.categorySlug, badge) || (badge?.slug === "pet-friendly" && p.petFriendly);
}

/** The design shows 8 cards first, then "show all". */
export const FIRST_PAGE = 8;
