"use client";
/*
  Shared on-screen state that several components need:
  - whether the My Local panel is open (the navbar button and the
    "Open my plan" card both open it)
  - the little "toast" message at the bottom of the screen
*/
import { createStore } from "@/lib/browser-store";

export const myLocalPanel = createStore(false);
export const openMyLocal = () => myLocalPanel.set(true);
export const closeMyLocal = () => myLocalPanel.set(false);

export const toastStore = createStore<{ id: number; message: string } | null>(null);
let toastId = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
/** Show a short message for 2.6 seconds (same as the design). */
export function toast(message: string) {
  toastStore.set({ id: ++toastId, message });
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toastStore.set(null), 2600);
}
