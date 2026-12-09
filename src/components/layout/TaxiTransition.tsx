"use client";
// Runs in the browser: it listens for link clicks and plays an animation.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { taxi } from "@/content/site";
import { prefersReducedMotion } from "@/lib/browser-store";

/*
  PAGE-CHANGE TAXI (ported from the design's trans() function).
  When you click a link to another page:
    1. a cream panel with a yellow kaali-peeli taxi slides across the screen
       (3.2 s, slow-fast-slow), the board on its roof shows the destination,
    2. halfway (1.6 s), when the panel covers the whole screen, the new page
       is swapped in underneath,
    3. the panel slides away and shows the new page.
  Browser Back/Forward buttons: Next.js changes the page at once (it can't
  be held back), so the panel covers the screen straight away, the new
  page loads underneath, and the taxi drives off to the right: the second
  half of the ride.
  "Reduce motion" setting on: no taxi, the page changes straight away.
*/

const DURATION = 3200; // ms, from the design
const SWAP_AT = 1600; // ms: swap the page when the screen is covered
const HALF_RIDE = DURATION - SWAP_AT; // Back/Forward: only the second half

/** The station shown on the taxi's roof board for an address like "/events/abc". */
function stationFor(pathname: string) {
  const first = "/" + (pathname.split("/")[1] ?? "");
  return taxi.stations[first] ?? taxi.otherStation;
}

export function TaxiTransition() {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const horn = useRef<SVGGElement>(null);
  const [station, setStation] = useState("");
  // The page on screen, to tell a real page change from a "#section" jump on Back/Forward
  const pathname = usePathname();
  const shownPath = useRef(pathname);
  useEffect(() => {
    shownPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let busy = false; // a taxi is on screen
    let swapped = false; // ...and the page has already been swapped
    let target = "";

    async function drive(href: string) {
      target = href;
      if (prefersReducedMotion()) return router.push(href);
      if (busy) {
        // Clicked again mid-ride: go to the newest choice
        if (swapped) router.push(href);
        return;
      }
      const w = wrap.current, p = panel.current;
      if (!w || !p) return router.push(href);

      busy = true;
      swapped = false;
      setStation(stationFor(new URL(href, location.href).pathname));
      w.style.visibility = "visible";
      const ride = p.animate(
        [{ transform: "translateX(-100%)" }, { transform: "translateX(100%)" }],
        { duration: DURATION, easing: "cubic-bezier(.35,0,.65,1)" },
      );
      // "pom pom" speech bubble pops up in the middle of the ride
      horn.current?.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.38 }, { opacity: 1, offset: 0.42 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 0.64 }, { opacity: 0 }],
        { duration: DURATION },
      );
      setTimeout(() => {
        swapped = true;
        router.push(target);
      }, SWAP_AT);
      try {
        await ride.finished;
      } catch {
        // animation was cancelled: nothing to do
      }
      w.style.visibility = "";
      busy = false;
    }

    // Catch link clicks before Next.js's <Link> does. Calling preventDefault()
    // tells <Link> not to navigate; drive() navigates after the taxi arrives.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      // Only real page changes inside our site (not "#top", not other websites)
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      drive(url.pathname + url.search + url.hash);
    };
    // Back/Forward: half ride. The panel starts out covering the screen
    // (so the page swap underneath isn't seen) and drives off to the right.
    async function halfRide() {
      const w = wrap.current, p = panel.current;
      if (!w || !p) return;
      busy = true;
      swapped = true;
      setStation(stationFor(location.pathname));
      w.style.visibility = "visible";
      const ride = p.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(100%)" }],
        { duration: HALF_RIDE, easing: "cubic-bezier(.3,.6,.65,1)" }, // = the slowing-down half of the full ride
      );
      horn.current?.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.42 }, { opacity: 0 }],
        { duration: HALF_RIDE },
      );
      try {
        await ride.finished;
      } catch {
        // animation was cancelled: nothing to do
      }
      w.style.visibility = "";
      busy = false;
    }

    const onPopState = () => {
      // Skip: "reduce motion", a taxi already on screen, or only the #section changed
      if (prefersReducedMotion() || busy || location.pathname === shownPath.current) return;
      halfRide();
    };

    window.addEventListener("click", onClick, true); // "true" = before everything else
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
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
