import { dayOf } from "@/lib/events";
import type { Alert } from "@/lib/types";

/*
  News page rules (same as the design).
*/

/** Stories shown at first, and how many more "load more" adds. */
export const STORIES_PER_PAGE = 3;

/** Is the update valid today (between its validFrom and validUntil dates)? */
export const isCurrent = (a: Alert, today: number) => dayOf(a.validFrom) <= today && today <= dayOf(a.validUntil);

/** Updates from the last 2 days that you haven't marked as read get a "new" dot. */
export const isNewUpdate = (a: Alert, today: number, readIds: string[]) =>
  today - dayOf(a.validFrom) <= 2 && !readIds.includes(a.id);
