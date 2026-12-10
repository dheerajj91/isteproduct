"use client";

import { useEffect, useState } from "react";

import { api } from "../_lib/api";

/** Returns `value` once it has stopped changing for `delay` ms (for search boxes). */
export function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export type Area = { id: string; name: string; slug: string };

// The eight areas never change while the CMS is open, so load them once.
let areasCache: Promise<Area[]> | null = null;

/** The eight areas, from the public GET /api/areas. */
export function useAreas(): Area[] {
  const [areas, setAreas] = useState<Area[]>([]);
  useEffect(() => {
    areasCache ??= api<Area[]>("/api/areas").then((r) => {
      if (!r.ok) areasCache = null;
      return r.ok ? r.data : [];
    });
    let live = true;
    areasCache.then((list) => live && setAreas(list));
    return () => {
      live = false;
    };
  }, []);
  return areas;
}
