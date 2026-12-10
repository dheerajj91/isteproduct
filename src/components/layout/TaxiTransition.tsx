"use client";
// Runs in the browser: it watches every navigation and plays the taxi.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { taxi } from "@/content/site";
import { prefersReducedMotion } from "@/lib/browser-store";

/*
  PAGE-CHANGE TAXI (ported from the design's trans() function).
  It plays on EVERY navigation, from ONE place (this component):

  1. Link clicks: one listener on the whole window catches every click on a
     link inside our site, before Next.js's <Link> does. Also links to the
     page you're already on (e.g. the logo on Home) and "#section" links.
       a. a cream panel with a yellow kaali-peeli taxi drives in until it
          covers the screen (1.4 s); the board on its roof shows the destination,
       b. the page changes underneath; the taxi waits until the new page is
          really on screen (at most 8 s),
       c. the taxi drives off to the right (1.4 s) and shows the new page.
     Whole ride: 2.8 s, the page swaps at 1.4 s (design v29).
  2. Browser Back/Forward: the browser changes the page at once (it can't be
     held back), so the new page shows for a moment; then the same full
     ride plays: in from the left, wait for the page, off to the right.
  3. Fallback: if the page changes in any other way while no taxi is on
     screen, the same ride plays.

  ONE DIRECTION ONLY: the taxi always faces right and only ever moves to
  the right. It starts fully off the left edge and ends fully off the right
  edge; it never reverses or jumps.
  - A newer click or Back while the taxi is driving in or covering the
    screen: it keeps going from where it is (the roof board changes).
  - A newer click while it's driving off: it finishes driving off, then a
    new taxi comes in from the left for the newest click.
  - Back/Forward while it's driving off: it just finishes (that reveals the
    new page); no second taxi.
  Every navigation gets a new ticket number; only the newest one may act.
  "Reduce motion" setting on: no taxi, the page changes straight away.
*/

const DRIVE_IN = 1400; // ms: from off-screen left to covering the screen (design v29: half of 2.8 s)
const DRIVE_OFF = 1400; // ms: from covering the screen to gone on the right
const WAIT_MAX = 8000; // ms: the longest the taxi waits for a slow page

// The design's slow-fast-slow curve, split in two: speeding up, then slowing down.
const EASE_IN = "cubic-bezier(.35,0,.7,.4)";
const EASE_OUT = "cubic-bezier(.3,.6,.65,1)";

// "pom pom" speech bubble timings
const HORN_IN: Keyframe[] = [{ opacity: 0 }, { opacity: 0, offset: 0.76 }, { opacity: 1, offset: 0.84 }, { opacity: 1 }]; // pops up as the screen gets covered
const HORN_OUT: Keyframe[] = [{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0, offset: 0.28 }, { opacity: 0 }]; // already up: goes away

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Wait for an animation to end (also fine if it was cancelled)
const finished = (a: Animation) => a.finished.then(() => {}, () => {});
// Address without the "#section": the part that decides which page is on screen
const pageOf = (url: URL | Location) => url.pathname + url.search;

/** The station shown on the taxi's roof board for an address like "/events/abc". */
function stationFor(pathname: string) {
  const first = "/" + (pathname.split("/")[1] ?? "");
  return taxi.stations[first] ?? taxi.otherStation;
}

/** CMS pages (/admin…). The taxi is not loaded there (the CMS has its own root layout);
    this check is a safety net, e.g. for a link from the website into the CMS. */
const isCms = (path: string) => path === "/admin" || path.startsWith("/admin/");

export function TaxiTransition() {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const horn = useRef<SVGGElement>(null);
  const [station, setStation] = useState("");

  // Set up below; the route-change fallback calls it.
  const onRouteChange = useRef<() => void>(() => {});
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    onRouteChange.current();
  }, [pathname]);

  useEffect(() => {
    let ticket = 0; // goes up by one for every navigation; only the newest may act
    let phase: "idle" | "in" | "off" = "idle"; // "in" = driving in or covering the screen, "off" = driving off
    let leaving: Promise<void> = Promise.resolve(); // the drive-off playing now (if any)
    let drivingIn: Animation | null = null; // the drive-in playing now (if any)
    let running: Animation[] = []; // the panel/horn animations playing now

    const w = () => wrap.current;
    const p = () => panel.current;

    /** Where the panel is now, in % of its own width (-100 = off left, 0 = covering, 100 = off right). */
    const panelX = () => {
      const el = p();
      if (!el || !el.offsetWidth) return -100;
      return (new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 / el.offsetWidth) * 100;
    };

    /** Start new panel + horn animations, then stop the old ones (in that order, so nothing flickers). */
    function play(panelFrames: Keyframe[], panelOptions: KeyframeAnimationOptions, hornFrames: Keyframe[]) {
      const el = p();
      if (!el) return null;
      const ride = el.animate(panelFrames, { ...panelOptions, fill: "forwards" });
      const bubble = horn.current?.animate(hornFrames, { duration: panelOptions.duration, fill: "forwards" });
      running.forEach((a) => a.cancel());
      running = bubble ? [ride, bubble] : [ride];
      return ride;
    }

    function show(destination: string) {
      setStation(stationFor(destination));
      const el = w();
      if (el) el.style.visibility = "visible";
    }

    function hide() {
      running.forEach((a) => a.cancel());
      running = [];
      const el = w();
      if (el) el.style.visibility = "";
      phase = "idle"; // the panel is back off the left edge (its start position)
    }

    /** Drive in (to the right) from wherever the panel is now until it covers the screen. True if still the newest ticket. */
    async function cover(my: number) {
      // Already driving in (a quick second click): don't restart, just keep that same drive going.
      if (phase === "in" && drivingIn?.playState === "running") {
        await finished(drivingIn);
        return my === ticket;
      }
      phase = "in";
      const from = Math.min(0, panelX()); // left of the covering spot: only ever moves right
      const duration = (-from / 100) * DRIVE_IN;
      const ride = play([{ transform: `translateX(${from}%)` }, { transform: "translateX(0)" }], { duration, easing: EASE_IN }, HORN_IN);
      drivingIn = ride;
      if (ride) await finished(ride);
      return my === ticket;
    }

    /** Drive off to the right, then hide (back to the start position, off the left edge). */
    function driveOff() {
      phase = "off";
      const ride = play([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], { duration: DRIVE_OFF, easing: EASE_OUT }, HORN_OUT);
      leaving = (ride ? finished(ride) : Promise.resolve()).then(() => {
        if (phase === "off") hide();
      });
      return leaving;
    }

    /** Wait until the address bar shows `page` (= the new page is on screen). True if still the newest ticket. */
    async function waitFor(page: string, my: number) {
      const until = Date.now() + WAIT_MAX;
      while (my === ticket && pageOf(location) !== page && Date.now() < until) await sleep(50);
      await sleep(50); // one more moment for the browser to draw it
      return my === ticket;
    }

    /** Change the page (or, for the page you're on, go back to its top / its #section). */
    function goTo(url: URL) {
      const href = url.pathname + url.search + url.hash;
      if (pageOf(url) !== pageOf(location)) return router.push(href);
      if (url.hash) {
        if (url.hash !== location.hash) history.pushState(history.state, "", href);
        document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
      } else {
        if (location.hash) history.pushState(history.state, "", href);
        window.scrollTo(0, 0);
      }
    }

    /**
     * One ride, always left to right: in from the left (or on from where the
     * taxi already is), `change` the page once the screen is covered, wait for
     * `page` to be on screen, then off to the right.
     */
    async function trip(destination: string, page: string, change?: () => void) {
      const my = ++ticket;
      if (phase === "off") {
        await leaving; // let the taxi that's leaving finish; a new one starts from the left
        if (my !== ticket) return; // an even newer navigation took over
      }
      show(destination);
      if (!(await cover(my))) return; // a newer navigation took over
      change?.();
      if (!(await waitFor(page, my))) return;
      await driveOff();
    }

    // 1. A link was clicked: full ride, the page changes under the taxi.
    function ride(url: URL) {
      if (prefersReducedMotion()) {
        ticket++;
        return goTo(url);
      }
      trip(url.pathname, pageOf(url), () => goTo(url));
    }

    // 2 + 3. The page already changed (Back/Forward, or anything else): the same full ride.
    function afterPageChanged() {
      if (prefersReducedMotion() || isCms(location.pathname)) return;
      if (phase === "off") {
        ticket++; // cancel a click that was waiting for this taxi: the browser's page wins
        return; // the taxi driving off already reveals the new page
      }
      trip(location.pathname, pageOf(location));
    }

    // Catch link clicks before Next.js's <Link> does. Calling preventDefault()
    // tells <Link> not to navigate; ride() navigates once the screen is covered.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      if (a.hasAttribute("data-no-taxi")) return; // e.g. "Skip to main content": the browser jumps and moves focus itself
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return; // other websites, mailto: ...
      // A link into the CMS (/admin) is a different app: let the browser load it normally.
      if (isCms(location.pathname) || isCms(url.pathname)) return;
      e.preventDefault();
      ride(url);
    };

    // Back/Forward
    const onPopState = () => afterPageChanged();

    // Fallback: the page changed while no taxi was showing. (Our own rides and
    // Back/Forward put the taxi on screen BEFORE the page changes, so they don't count.)
    onRouteChange.current = () => {
      if (phase === "idle") afterPageChanged();
    };

    window.addEventListener("click", onClick, true); // "true" = before everything else
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      onRouteChange.current = () => {};
    };
  }, [router]);

  return (
    <div ref={wrap} aria-hidden="true" className="pointer-events-none invisible fixed inset-0 z-95 overflow-hidden">
      <div
        ref={panel}
        style={{ transform: "translateX(-100%)" }}
        className="absolute inset-y-0 -left-[15%] w-[130%] bg-cream after:absolute after:inset-x-0 after:top-1/2 after:mt-[54px] after:border-t-[5px] after:border-dashed after:border-ink after:content-['']"
      >
        <svg
          viewBox="0 0 420 150" fill="none" strokeWidth={2.5} strokeLinejoin="round"
          className="absolute top-1/2 left-1/2 -mt-[88px] w-[min(420px,80vw)] -translate-x-1/2 overflow-visible stroke-ink"
        >
          {/* puffs of dust behind the taxi */}
          {[8, 6, 9].map((r, i) => (
            <circle
              key={i} cx="8" cy="136" r={r}
              className="animate-taxi-dust fill-grey stroke-none opacity-0 [transform-box:fill-box] [transform-origin:center]"
              style={{ animationDelay: `${i * 0.23}s` }}
            />
          ))}
          {/* body (bobs up and down) */}
          <g className="animate-taxi-bob">
            <path d="M10 118V82Q10 66 28 66H92L118 30H300L334 66H392Q410 66 410 84V118Z" className="fill-taxi" />
            <path d="M102 62L124 36H204V62ZM214 36H294L320 62H214Z" className="fill-paper" />
            <rect x="10" y="86" width="400" height="22" className="fill-ink" />
            <text x="210" y="102" textAnchor="middle" fontSize="13" className="fill-taxi stroke-none font-sans font-bold">{taxi.fare}</text>
            <rect x="148" y="6" width="124" height="24" rx="4" className="fill-paper" />
            <text x="210" y="23" textAnchor="middle" fontSize="14" className="fill-ink stroke-none font-sans font-bold">{station}</text>
            <circle cx="402" cy="76" r="5" className="fill-gold" />
          </g>
          {/* wheels (bounce faster, spokes spin) */}
          {[90, 330].map((x) => (
            <g key={x} className="animate-taxi-bob [animation-direction:alternate-reverse] [animation-duration:.15s]">
              <circle cx={x} cy="120" r="20" className="fill-ink" />
              <circle cx={x} cy="120" r="8" className="fill-paper" />
              <path d={`M${x} 112V128M${x - 8} 120H${x + 8}`} className="animate-spin [animation-duration:.45s] [transform-box:fill-box] [transform-origin:center]" />
            </g>
          ))}
          {/* "pom pom" horn bubble */}
          <g ref={horn} opacity="0">
            <path d="M300 -30H392Q404 -30 404 -18V-6Q404 6 392 6H340L322 20L326 6H300Q288 6 288 -6V-18Q288 -30 300 -30Z" className="fill-paper" />
            <text x="346" y="-5" textAnchor="middle" fontSize="18" className="fill-verm-dark stroke-none font-hand font-bold">{taxi.horn}</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
