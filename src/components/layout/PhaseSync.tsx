"use client";

import { useLayoutEffect } from "react";
import { phaseForHour } from "@/lib/phase";

/**
 * Re-applies <html data-phase> after hydration. In production the inline
 * PHASE_SCRIPT has already set it, so this is a no-op; in development React
 * Strict Mode's remount clears attributes it does not manage on <html>.
 */
export function PhaseSync() {
  useLayoutEffect(() => {
    document.documentElement.dataset.phase = phaseForHour(new Date().getHours());
  }, []);
  return null;
}
