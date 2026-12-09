"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "@/lib/browser-store";

/*
  Soft fade-in for cards that newly appear in a list (after a filter, a
  search, "See all", "Load more"...).
  - Give the returned ref (or your own) to the element that holds the cards.
  - After every update, each card that wasn't there before fades in.
    Cards that were already on screen don't move.
  - Nothing fades on the first load, so the page never flickers.
  - Only the opacity changes, so the cards' tilt, hover lift and wiggle are untouched.
  - The time comes from --motion-fade in globals.css. "Reduce motion" on: no fade.
*/
export function useFadeInNew<T extends HTMLElement>(existingRef?: RefObject<T | null>) {
  const ownRef = useRef<T>(null);
  const ref = existingRef ?? ownRef;
  const seen = useRef<WeakSet<Element> | null>(null);

  // No dependency list on purpose: check after every update (it's only a quick look at the children).
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const items = [...box.children];
    if (seen.current && !prefersReducedMotion()) {
      const ms = parseFloat(getComputedStyle(box).getPropertyValue("--motion-fade")) || 0;
      for (const el of items) {
        if (!seen.current.has(el)) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-out" });
      }
    }
    seen.current = new WeakSet(items);
  });

  return ref;
}
