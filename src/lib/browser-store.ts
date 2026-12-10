"use client";
/*
  Tiny helpers for values that only exist in the browser.

  - createStore(): a value kept in memory (e.g. "is the My Local panel open?").
  - createLocalStore(): a value saved in the browser's localStorage, so it
    survives a page refresh (e.g. saved places, today's poll vote).

  Components read them with useStore(). This uses React's
  useSyncExternalStore, which first shows the same thing the server showed
  (no hydration errors), then switches to the real browser value.
*/
import { useSyncExternalStore } from "react";

export type Store<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
  /** What the server renders (the browser value isn't known there). */
  initial: T;
};

/** A value kept in memory while the page is open. */
export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    initial,
    get: () => value,
    set: (next) => {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/**
 * A value saved in localStorage under "ml_<key>" (same keys as the design).
 * `check` cleans up whatever was stored (people can edit localStorage, so
 * never trust it blindly) and returns `initial` if it's unusable.
 */
export function createLocalStore<T>(key: string, initial: T, check: (raw: unknown) => T): Store<T> {
  const storageKey = `ml_${key}`;
  const listeners = new Set<() => void>();
  // Remember the last parsed value so React gets the same object each time.
  let lastRaw: string | null | undefined;
  let lastValue = initial;

  const get = () => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey);
    } catch {
      /* storage blocked (private mode): fall back to initial */
    }
    if (raw !== lastRaw) {
      lastRaw = raw;
      try {
        lastValue = raw == null ? initial : check(JSON.parse(raw));
      } catch {
        lastValue = initial;
      }
    }
    return lastValue;
  };

  return {
    initial,
    get,
    set: (value) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        /* ignore: storage full or blocked */
      }
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      // Also update if another tab changes the same value.
      const onStorage = (e: StorageEvent) => e.key === storageKey && l();
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}

/** Read a store inside a component; re-renders when it changes. */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

/** True when the person has asked their device for less animation. */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A motion time from globals.css (e.g. "--motion-fade"), in milliseconds.
    The browser may give it as "300ms" or as ".3s" (the CSS gets shortened), so both are understood. */
export function motionMs(el: Element, name: string) {
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(value) || 0;
  return value.endsWith("ms") ? n : value.endsWith("s") ? n * 1000 : n;
}

/** Today's date as a whole-day number (changes at local midnight). */
export function dayNumber(d = new Date()) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

const noop = () => () => {};
/** Today's day number in the browser; null on the server and during hydration. */
export function useToday(): number | null {
  return useSyncExternalStore(noop, () => dayNumber(), () => null);
}
