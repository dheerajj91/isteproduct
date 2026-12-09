"use client";
/*
  Shared on-screen state that several components need:
  - whether the My Local panel is open (the navbar button and the
    "Open my plan" card both open it)
  - the little "toast" message at the bottom of the screen
  - a "Show on map" route from My Local, waiting for the homepage map to play it
*/
import { createStore } from "@/lib/browser-store";

export const myLocalPanel = createStore(false);
export const openMyLocal = () => myLocalPanel.set(true);
export const closeMyLocal = () => myLocalPanel.set(false);

/** One stop of a "Show on map" route: the neighbourhood, and what the toast says. */
export type RouteStop = { areaSlug: string; title: string; slot: string };
/** A route for the map's train. fromOtherPage: we're travelling to Home first (taxi). */
export type RouteRequest = { stops: RouteStop[]; fromOtherPage: boolean };
export const mapRoute = createStore<RouteRequest | null>(null);
export const requestMapRoute = (route: RouteRequest) => mapRoute.set(route);

export const toastStore = createStore<{ id: number; message: string } | null>(null);
let toastId = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
/** Show a short message for 2.6 seconds (same as the design). */
export function toast(message: string) {
  toastStore.set({ id: ++toastId, message });
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toastStore.set(null), 2600);
}
