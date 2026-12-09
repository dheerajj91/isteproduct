"use client";
// Runs in the browser: it needs today's date, a timer and the buttons.

import { useCallback, useEffect, useRef, useState } from "react";
import { home } from "@/content/site";
import { Container } from "@/components/ui/Container";
import { closeAlerts, useAlertsClosed } from "@/lib/browser-data";
import { prefersReducedMotion, useToday } from "@/lib/browser-store";
import { isCurrent } from "@/lib/news";
import type { Alert } from "@/lib/types";
import { toast } from "@/lib/ui-store";

/*
  The marigold city-alert strip (design v16).
  - Shows one alert at a time and moves to the next every few seconds.
  - Stops moving while the mouse or keyboard is on the bar, while the
    browser tab is hidden, and while it's paused. After you move away it
    waits a full turn on the same alert before moving on.
  - Changing alert: the old one fades out and the new one fades in.
  - Pause/Play, Next and ✕ (close; remembered in this browser).
  - Only alerts that are valid today are shown. "Today" is only known in
    the browser, so the bar appears once the page is running there.
  - "Reduce motion" setting on: starts paused.
  - Until "today" is known, an invisible copy of the bar holds its space,
    so the page doesn't jump down when the real bar appears (it fades in).
*/

const ROTATE_EVERY_MS = 4000;
const FADE_MS = 300; // how long the old alert takes to fade out (the new one fades in just as fast)

export function AlertBar({ alerts }: { alerts: Alert[] }) {
  const today = useToday();
  const closed = useAlertsClosed();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => prefersReducedMotion());
  const [holding, setHolding] = useState(false); // mouse or keyboard is on the bar
  const [fading, setFading] = useState(false); // the old alert is fading out
  const fadeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const current = today === null ? [] : alerts.filter((a) => isCurrent(a, today));
  const count = current.length;

  // Move to the next alert: fade the old one out, swap the text, fade the new one in.
  // ("Reduce motion" on: swap straight away.)
  const goNext = useCallback(() => {
    if (fadeTimer.current) return; // already changing
    const swap = () => {
      fadeTimer.current = undefined;
      setIndex((i) => (i + 1) % count);
      setFading(false);
    };
    if (prefersReducedMotion()) return swap();
    setFading(true);
    fadeTimer.current = setTimeout(swap, FADE_MS);
  }, [count]);
  useEffect(() => () => clearTimeout(fadeTimer.current), []);

  // Next alert after a full turn. Any change (Next, pause, hover...) restarts the wait.
  useEffect(() => {
    if (paused || holding || count < 2) return;
    let id = setTimeout(function step() {
      // Tab hidden: don't move on, check again later
      if (document.hidden) id = setTimeout(step, ROTATE_EVERY_MS);
      else goNext();
    }, ROTATE_EVERY_MS);
    return () => clearTimeout(id);
  }, [index, paused, holding, count, goNext]);

  const waiting = today === null; // not known yet: hold the space, invisibly
  if (closed || alerts.length === 0 || (!waiting && count === 0)) return null;
  const alert = waiting ? alerts[0] : current[index % count];
  const button = "min-h-11 min-w-11 cursor-pointer px-2 text-sm font-bold underline underline-offset-[3px]";

  return (
    <section
      aria-label="City alerts"
      aria-hidden={waiting || undefined}
      inert={waiting}
      className={`bg-gold py-1 text-sm text-ink transition-opacity duration-(--motion-fade) ${waiting ? "opacity-0" : "opacity-100"}`}
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={(e) => {
        // Only when focus leaves the bar, not when it moves between its buttons
        if (!e.currentTarget.contains(e.relatedTarget)) setHolding(false);
      }}
    >
      <Container className="flex items-center gap-1">
        <b className="mr-1.5 hidden shrink-0 sm:block">{home.alertLabel}</b>
        <p className={`min-w-0 flex-1 py-1.5 transition-opacity duration-300 ${fading ? "opacity-0" : "opacity-100"}`}>
          {alert.message}
        </p>
        {/* While waiting, show what the server showed ("Pause"): "reduce motion" is only known in the browser */}
        <button type="button" aria-pressed={!waiting && paused} onClick={() => setPaused((p) => !p)} className={button}>
          {paused && !waiting ? home.alertButtons.play : home.alertButtons.pause}
        </button>
        <button type="button" onClick={goNext} className={button}>
          {home.alertButtons.next}
        </button>
        <button
          type="button"
          aria-label={home.alertButtons.close}
          onClick={() => {
            // The bar (and this button) disappears: move focus to the page content
            document.getElementById("main")?.focus({ preventScroll: true });
            closeAlerts();
            toast(home.alertClosedToast);
          }}
          className={button}
        >
          ✕
        </button>
      </Container>
    </section>
  );
}
