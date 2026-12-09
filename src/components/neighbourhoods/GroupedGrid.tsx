import type { ReactNode } from "react";

/*
  Category groups (e.g. "Cafes", "Hidden gems") on a neighbourhood page.
  On wide laptops (1280px+) the groups share one set of columns and sit side
  by side, so a group with 1 card and a group with 2 cards fill one row
  instead of leaving most of each row empty. Smaller screens: one group under
  the other, as before.
*/

const COLUMNS = { 3: "xl:grid-cols-3", 4: "xl:grid-cols-4" } as const;
// Written out in full so Tailwind finds the class names
const SPAN = ["", "xl:col-span-1", "xl:col-span-2", "xl:col-span-3", "xl:col-span-4"];

type Columns = keyof typeof COLUMNS;

/** Wraps all the groups of one section. columns = cards per row on wide laptops. */
export function GroupedGrid({ columns, children }: { columns: Columns; children: ReactNode }) {
  return <div className={`xl:grid xl:items-start xl:gap-x-6 ${COLUMNS[columns]}`}>{children}</div>;
}

/** One group: as wide as its cards (up to a full row). Put its heading and card list inside. */
export function Group({ columns, count, className = "", children }: { columns: Columns; count: number; className?: string; children: ReactNode }) {
  return <div className={`xl:grid xl:grid-cols-subgrid xl:gap-y-0 ${SPAN[Math.min(count, columns)]} ${className}`}>{children}</div>;
}

/** Add to a group's heading and its card list, so they line up with the shared columns. */
export const inGroup = "xl:col-span-full";
export const cardsInGroup = "xl:col-span-full xl:grid-cols-subgrid";
