/*
 * Time-of-day theming. The phase is set as <html data-phase="..."> and
 * src/styles/theme.css changes the colour roles for each phase.
 *
 * The phase depends on the visitor's clock, so it cannot be rendered on the
 * server. It is applied by PHASE_SCRIPT before first paint (no flash) and
 * re-applied by <PhaseSync /> after React's dev-mode remount.
 */

export type Phase = "dawn" | "day" | "golden" | "night";

export function phaseForHour(hour: number): Phase {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "golden";
  return "night";
}

/** Inline <head> script. Kept in sync with phaseForHour by construction. */
export const PHASE_SCRIPT = `(function(){try{document.documentElement.dataset.phase=(${phaseForHour.toString()})(new Date().getHours())}catch(e){}})()`;
