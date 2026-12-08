"use client";
import { useEffect, useState } from "react";
import { findMatchingIds } from "@/lib/search-action";
import type { ContentType } from "@/lib/types";

/**
 * The search box's brain, used by the Events, Places and News pages.
 *   const search = useSearch("place");
 *   search.query / search.setQuery   -> the text in the box
 *   search.matches(id)               -> does this item match? (true when the box is empty)
 * It waits until you stop typing for 0.2 s, then asks the server.
 */
export function useSearch(type: ContentType) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; ids: string[] } | null>(null);
  const trimmed = query.trim();

  useEffect(() => {
    if (!trimmed) return;
    let stale = false; // set when you type again before the answer arrives
    const timer = setTimeout(async () => {
      const ids = await findMatchingIds(trimmed, type);
      if (!stale) setResult({ query: trimmed, ids });
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [trimmed, type]);

  const active = trimmed !== "";
  // Until the first answer for this search arrives, keep showing the last results.
  const ids = active && result ? new Set(result.ids) : null;
  return {
    query,
    setQuery,
    active,
    clear: () => setQuery(""),
    matches: (id: string) => !ids || ids.has(id),
  };
}
