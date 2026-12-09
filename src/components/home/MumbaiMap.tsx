"use client";
// Runs in the browser: it reacts to clicks and animates the train.

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { home } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { SaveButton } from "@/components/mylocal/SaveButton";
import { prefersReducedMotion, useStore } from "@/lib/browser-store";
import { distanceKm, formatKm } from "@/lib/geo";
import { MAP_TIME_MODES, useAutoMapTime, type MapTimeMode } from "@/lib/map-theme";
import type { Neighbourhood } from "@/lib/types";
import { mapRoute, toast } from "@/lib/ui-store";

/*
  The hand-drawn map of Mumbai from the design (v16).
  The drawing is 600 x 640 units. Each neighbourhood's dot position comes
  from the data (neighbourhood.mapPosition), so stops are not hard-coded here.
  The train travels along the rails to the chosen stop (same logic as the design).

  Time of day (Auto / Sunrise / Sunset / Night): the frame gets
  data-map-time="sunrise|sunset|night". Every colour and setting that changes
  (sky, sea, land, sun position, stars, moon, lit windows, shadows, train
  headlight...) is a CSS variable defined in globals.css, so the drawing
  below never needs to know which time it is.
*/

/** One stop on the map, plus the info its "ticket" shows. */
export type MapStop = Pick<
  Neighbourhood,
  "slug" | "name" | "shortName" | "nameMarathi" | "region" | "description" | "mapPosition" | "coordinates"
> & {
  topPlace: { id: string; title: string } | null;
  nextEvent: string | null;
};

/* ---------- The train (ported from the design's go() function) ----------
   The rails are 3 SVG lines: the main line (Colaba to the top) and two
   branches that start at the Andheri junction (to Juhu and to Powai).
   A position on the rails = which line + how far along it ("l", in units). */
type Track = "main" | "juhu" | "powai";
type RailPos = { track: Track; l: number };
type Rails = Record<Track, SVGPathElement>;
type Segment = [Track, number, number]; // ride this line from one distance to another

const TRACKS: Track[] = ["main", "juhu", "powai"];

/** How far along `path` the point closest to (x, y) is. Checks every 2 units. */
function nearestLength(path: SVGPathElement, x: number, y: number) {
  let best = 0, bestD = Infinity;
  for (let l = 0, n = path.getTotalLength(); l <= n; l += 2) {
    const q = path.getPointAtLength(l), d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < bestD) { bestD = d; best = l; }
  }
  return best;
}

/** Which rail each stop sits on, and where along it. Worked out once. */
function railPositions(rails: Rails, stops: MapStop[]) {
  const junction = nearestLength(rails.main, 240, 260); // where the branches leave the main line
  const stopsOnRails = stops.map(({ mapPosition: { x, y } }) => {
    let best: RailPos = { track: "main", l: 0 }, bestD = Infinity;
    for (const track of TRACKS) {
      const l = nearestLength(rails[track], x, y), q = rails[track].getPointAtLength(l);
      const d = (q.x - x) ** 2 + (q.y - y) ** 2;
      if (d < bestD - 0.5) { bestD = d; best = { track, l }; } // ties go to the main line
    }
    return best;
  });
  return { junction, stopsOnRails };
}

/** Direction (degrees) the train faces at distance l when moving forwards (dir 1) or backwards (-1). */
function heading(path: SVGPathElement, l: number, dir: number) {
  const n = path.getTotalLength();
  let l2 = l + dir * 3;
  if (l2 < 0 || l2 > n) { l2 = l; l -= dir * 3; }
  const a = path.getPointAtLength(Math.max(0, Math.min(n, l)));
  const b = path.getPointAtLength(Math.max(0, Math.min(n, l2)));
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/**
 * Move the train from where it is now to `target`.
 * Returns a function that stops the animation (used if another stop is
 * chosen before the train arrives: it then sets off from where it stopped).
 */
function driveTrain(rails: Rails, train: SVGGElement, junction: number, now: RefObject<RailPos>, target: RailPos, instant: boolean) {
  let raf = 0;
  const put = (track: Track, l: number, angle: number) => {
    const p = rails[track];
    l = Math.max(0, Math.min(p.getTotalLength(), l));
    const q = p.getPointAtLength(l);
    now.current = { track, l };
    train.setAttribute("transform", `translate(${q.x} ${q.y}) rotate(${angle})`);
  };

  const from = now.current;
  if (from.track === target.track && Math.abs(from.l - target.l) < 1) return () => {};

  // Plan the trip: off a branch back to the junction, along the main line,
  // then out along the target's branch if it's on one.
  const plan: Segment[] = [];
  let l = from.l;
  if (from.track !== "main") { plan.push([from.track, l, 0]); l = junction; }
  if (target.track === "main") plan.push(["main", l, target.l]);
  else { plan.push(["main", l, junction]); plan.push([target.track, 0, target.l]); }
  const legs = plan.filter((s) => Math.abs(s[1] - s[2]) > 0.5);
  const last = legs[legs.length - 1];
  const total = legs.reduce((sum, s) => sum + Math.abs(s[2] - s[1]), 0);

  const arrive = () =>
    last ? put(target.track, target.l, heading(rails[last[0]], last[2], Math.sign(last[2] - last[1]))) : put(target.track, target.l, -90);
  if (instant || !last) { arrive(); return () => {}; }

  // Place the train `d` units into the trip.
  const at = (d: number) => {
    let done = 0;
    for (const s of legs) {
      const len = Math.abs(s[2] - s[1]), dir = Math.sign(s[2] - s[1]);
      if (d <= done + len || s === last) {
        const pos = s[1] + dir * (d - done);
        put(s[0], pos, heading(rails[s[0]], pos, dir));
        return;
      }
      done += len;
    }
  };

  // Timing from the design: 0.8 s plus 6 ms per unit, at most 3.4 s,
  // speeding up then slowing down ("ease in-out"), then a little 0.42 s bounce.
  const duration = Math.min(3400, 800 + total * 6);
  const t0 = performance.now();
  const step = (time: number) => {
    const u = Math.min(1, (time - t0) / duration);
    const eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    at(total * eased);
    if (u < 1) { raf = requestAnimationFrame(step); return; }
    const t1 = performance.now();
    const bounce = (m: number) => {
      const v = Math.min(1, (m - t1) / 420);
      at(total + 7 * Math.sin(Math.PI * v) * (1 - v));
      if (v < 1) raf = requestAnimationFrame(bounce);
      else arrive();
    };
    raf = requestAnimationFrame(bounce);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/** How far the train travels from `from` to `to` (same trip plan as driveTrain; the design's dst()). */
function tripLength(from: RailPos, to: RailPos, junction: number) {
  if (from.track === to.track) return Math.abs(from.l - to.l);
  const offBranch = from.track === "main" ? Math.abs(from.l - junction) : from.l;
  const ontoBranch = to.track === "main" ? Math.abs(to.l - junction) : to.l;
  return offBranch + ontoBranch;
}

/* ---------- My Local "Show on map" route (the design's runRoute()) ---------- */
const ROUTE_AFTER_TAXI = 1700; // ms: came from another page, let the taxi drive off first
const ROUTE_AFTER_SCROLL = 600; // ms: after scrolling to the map
const ROUTE_PAUSE = 900; // ms: at each stop after the train arrives
const ROUTE_BOUNCE = 420; // ms: the train's little arrival bounce
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- "You are here" marker (for the gossip card's "Where am I?") ----------
   Same maths as the design: the marker sits in the real direction of you
   from the stop, at 14 drawing units per km, kept inside the map. */
function youMarker(stop: MapStop, me: { lat: number; lng: number }) {
  const { x, y } = stop.mapPosition, s = stop.coordinates;
  const d = distanceKm(me, s);
  const rad = (v: number) => (v * Math.PI) / 180;
  const vx = (me.lng - s.lng) * Math.cos(rad(s.lat)) * 111.3;
  const vy = (me.lat - s.lat) * 110.6;
  const ux = d < 0.01 ? -1 : vx / d, uy = d < 0.01 ? 0 : -vy / d;
  let r = Math.max(d * 14, 36);
  const room = Math.min(
    ux > 0.001 ? (576 - x) / ux : ux < -0.001 ? (24 - x) / ux : 1e9,
    uy > 0.001 ? (616 - y) / uy : uy < -0.001 ? (150 - y) / uy : 1e9,
  );
  const far = r > room; // too far to draw to scale: pin it to the edge with an arrow
  if (far) r = room;
  const px = x + ux * r, py = y + uy * r;
  return {
    px, py, far,
    arrow: (Math.atan2(uy, ux) * 180) / Math.PI + 90,
    label: far ? `${formatKm(d)} km away` : "you",
    labelX: Math.max(70, Math.min(530, px)),
    labelY: py < 200 ? py + 40 : py - 32,
  };
}

/* ---------- Drawing helpers (same maths as the design file) ---------- */
type Pt = [number, number];

/** Turns a list of points into one smooth curved line. */
function smooth(p: Pt[]) {
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], e = p[Math.min(i + 2, p.length - 1)];
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
}

// Coastline of the city + the land across the harbour + an island.
const LAND =
  smooth([[150,130],[144,160],[150,186],[166,200],[158,214],[152,236],[155,256],[160,272],[162,292],[163,308],[164,320],[168,336],[180,352],[198,370],[210,390],[210,410],[203,426],[199,444],[200,456],[207,472],[213,486],[222,504],[234,524],[242,546],[243,566],[247,584],[249,600],[250,612],[258,628]]) +
  smooth([[258,628],[272,630],[290,622],[304,606],[314,586],[324,562],[334,540],[341,516],[345,492],[357,470],[376,452],[394,440],[420,448],[452,456],[480,450],[494,430],[486,404],[468,386],[452,366],[456,336],[466,300],[478,262],[486,222],[490,180],[484,130]]).replace("M", "L") + "Z" +
  smooth([[552,128],[556,170],[548,210],[554,250],[570,282],[604,298]]) + "L640 298L640 128Z" +
  smooth([[604,432],[572,438],[550,460],[542,492],[552,522],[576,542],[606,552]]) + "L640 552L640 432Z" +
  smooth([[430,492],[441,485],[454,492],[451,507],[438,513],[428,504],[430,492]]) + "Z";

const RAIL = smooth([[268,590],[262,540],[250,470],[242,410],[212,340],[240,260],[255,135]]);
const RAIL_POWAI = smooth([[240,260],[320,235],[400,215]]);
const RAIL_JUHU = smooth([[240,260],[210,272],[180,285]]);
const ROADS = [
  smooth([[285,505],[330,450],[372,395],[405,335],[430,275]]),
  smooth([[245,285],[330,270],[400,250],[440,232]]),
];
const TRAILS: Pt[][] = [
  [[266,610],[262,585],[256,566],[252,548],[244,530],[236,512],[228,494],[220,472],[216,456]],
  [[174,330],[176,312],[176,292],[182,268],[182,246],[184,224],[184,200],[178,172],[168,150]],
  [[292,596],[304,572],[314,548],[322,522],[330,498]],
  [[240,200],[300,215],[350,222],[396,215]],
  [[242,410],[290,395],[345,390],[372,395]],
];

// Little wave marks on the sea.
const WAVES: string[] = [];
for (let i = 0; i < 9; i++) WAVES.push(`M${20 + ((i * 47) % 100)} ${175 + i * 52}q8-8 16 0t16 0`);
for (let i = 0; i < 6; i++) {
  WAVES.push(`M${510 + ((i * 31) % 50)} ${150 + i * 55}q8-8 16 0t16 0`);
  WAVES.push(`M${380 + ((i * 53) % 170)} ${535 + i * 17}q8-8 16 0t16 0`);
}
// Sun reflection lines on the water.
const REFLECTION: Pt[] = [[138,34],[150,28],[164,22],[180,16],[198,10],[218,6]];

const BUILDINGS: { x: number; y: number; blocks: [number, number, number][] }[] = [
  { x: 285, y: 518, blocks: [[0,10,18],[12,14,26],[28,10,14],[40,12,22]] },
  { x: 285, y: 450, blocks: [[0,9,16],[11,12,20],[25,9,14],[36,11,18]] },
];
const PALMS: [number, number, number][] = [[385,288,1],[405,300,0.8],[345,352,1],[236,398,0.9],[320,215,0.8]];
const BOATS: [number, number, "verm" | "gold"][] = [[70,480,"verm"],[95,560,"gold"],[530,390,"verm"],[545,330,"gold"]];
const CLOUDS: Pt[] = [[90,42],[300,64],[480,36]];
const CLOUD_SIZE = [1, 1.2, 0.9];
const STARS: Pt[] = [[30,20],[70,95],[130,30],[180,70],[230,18],[270,60],[330,28],[380,80],[420,22],[470,56],[520,18],[560,70],[300,100],[210,105]];

/* Settings read from the time-of-day variables in globals.css */
const v = (name: string) => `var(--map-${name})`;
// Shadows of buildings and palms: stretch left at sunrise, right at sunset/night.
const shade: CSSProperties = {
  opacity: v("shade"),
  transformBox: "fill-box",
  transformOrigin: "0 50%",
  transform: `scaleX(${v("shade-dir")})`,
  transition: "transform 1.4s, opacity 1.2s",
};
// The sun moves along this arc across the sky.
const sunStyle: CSSProperties = {
  offsetPath: 'path("M50 128Q300 -80 550 128")',
  offsetDistance: v("sun-position"),
  offsetRotate: "0deg",
  opacity: v("sun-opacity"),
  transition: "offset-distance 1.6s ease-in-out, opacity 1.2s",
};

const waterLabel = "font-display italic font-bold fill-cream";

/* ---------- Small drawing pieces ---------- */
function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M2 0L34 6" className="fill-none stroke-ink" strokeWidth={5} strokeLinecap="round" style={shade} />
      <path d="M0 0Q4-14-1-26" className="fill-none stroke-ink" strokeWidth={3} strokeLinecap="round" />
      <path d="M-1-26Q-14-30-21-18M-1-26Q11-34 21-22M-1-26Q-9-38-17-35M-1-26Q7-39 15-37M-1-26Q0-16-7-11" className="fill-none stroke-olive" strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

function Boat({ x, y, color }: { x: number; y: number; color: "verm" | "gold" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0H30L25 9H5Z" className={color === "verm" ? "fill-verm" : "fill-gold"} />
      <path d="M15-2V-28L30-4Z" className="fill-cream stroke-ink" strokeWidth={1.2} />
    </g>
  );
}

/* ---------- The ticket that opens when a stop is chosen ---------- */
function Ticket({ stop, onClose }: { stop: MapStop; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Where it goes on tablets/laptops: somewhere inside the map (8px from its
  // edges) that keeps the train and the track visible. Every possible spot is
  // checked, and the one that covers the least track wins:
  //   - covering the red main line counts most (the train drives on it),
  //   - then the dotted branch lines to Juhu and Powai,
  //   - then the day/night switch under the map (only Powai, top right, has
  //     no other choice: it may overlap the switch's top edge a little),
  //   - the chosen stop itself is never covered.
  // If spots are equally good, the one nearest the stop wins.
  // (The design centres it above the stop, but that's right on top of the
  // line, so it hid the train.) On phones it slides up from the bottom of the
  // screen instead (see the classes), so nothing is set there.
  useLayoutEffect(() => {
    const el = ref.current;
    const map = el?.closest<HTMLElement>("#home-map");
    if (!el || !map) return;
    const place = () => {
      if (matchMedia("(max-width: 639px)").matches) {
        el.style.left = el.style.top = "";
        return;
      }
      const dot = map.querySelector('[data-pin][aria-pressed="true"] circle:last-of-type');
      const svg = map.querySelector("svg");
      const ctm = svg?.getScreenCTM();
      if (!dot || !svg || !ctm) return;
      // The map's inside (within its 3px border): left/top on the ticket count from there
      const outer = map.getBoundingClientRect(), d = dot.getBoundingClientRect();
      const f = { left: outer.left + map.clientLeft, top: outer.top + map.clientTop, width: map.clientWidth, height: map.clientHeight };
      const w = el.offsetWidth, h = el.offsetHeight;
      const cx = d.left + d.width / 2 - f.left, cy = d.top + d.height / 2 - f.top;

      // Points along the drawn track, in pixels inside the map
      const track = [...svg.querySelectorAll<SVGPathElement>("[data-rail]")].flatMap((rail) => {
        const weight = rail.dataset.rail === "main" ? 10 : 1;
        const length = rail.getTotalLength();
        return Array.from({ length: Math.ceil(length / 6) + 1 }, (_, i) => {
          const at = rail.getPointAtLength(Math.min(i * 6, length));
          const p = new DOMPoint(at.x, at.y).matrixTransform(ctm); // drawing units -> screen pixels
          return { x: p.x - f.left, y: p.y - f.top, weight };
        });
      });
      const sw = map.querySelector("[data-time-switch]")?.getBoundingClientRect();

      // Spots to try: every 4px, plus the very last one (right against the map's edge).
      // 8px from the edges; 4px at the bottom, so Powai (top right) has just enough room below it.
      const steps = (max: number) => [...Array.from({ length: Math.max(0, Math.floor((max - 8) / 4)) + 1 }, (_, i) => 8 + i * 4), max];
      let best = { cost: Infinity, left: 8, top: 8 };
      for (const left of steps(f.width - w - 8)) {
        for (const top of steps(f.height - h - 4)) {
          const covers = (x: number, y: number, margin: number) => x > left - margin && x < left + w + margin && y > top - margin && y < top + h + margin;
          let cost = covers(cx, cy, 12) ? 1e6 : 0; // never on the stop (its dot is about 10px round)
          for (const p of track) if (covers(p.x, p.y, 4)) cost += p.weight;
          if (sw && left < sw.right - f.left && left + w > sw.left - f.left) cost += 20 * Math.max(0, top + h - (sw.top - f.top)); // px over the switch
          cost += Math.hypot(left + w / 2 - cx, top + h / 2 - cy) / 1e4; // tie-break: nearer the stop
          if (cost < best.cost) best = { cost, left, top };
        }
      }
      el.style.left = `${best.left}px`;
      el.style.top = `${best.top}px`;
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [stop.slug]);

  // Move keyboard focus into the ticket when it opens (like the design).
  useEffect(() => ref.current?.focus({ preventScroll: true }), [stop.slug]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby="ticket-title"
      tabIndex={-1}
      data-ticket
      className="fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-auto rounded-t-[18px] border-[2.5px] border-ink bg-paper px-4 pt-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] text-ink shadow-sticker-lg max-sm:top-auto! max-sm:right-0! max-sm:bottom-0! max-sm:left-0! sm:absolute sm:inset-x-auto sm:bottom-auto sm:max-h-none sm:w-[300px] sm:overflow-visible sm:rounded-[10px] sm:pb-3"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={home.ticket.close}
        className="absolute top-1.5 right-2 h-8 w-8 cursor-pointer text-lg"
      >
        ✕
      </button>
      <small className="block text-[11px] font-bold tracking-[.12em] text-grey uppercase">{stop.region}</small>
      <b id="ticket-title" className="block pr-8 font-display text-2xl leading-tight text-indigo">{stop.name}</b>
      <span className="block font-marathi text-lg text-verm-dark">{stop.nameMarathi}</span>
      <p className="mt-1 text-sm leading-snug">{stop.description}</p>

      <dl className="mt-2 space-y-2 text-sm leading-snug">
        <div>
          <dt className="text-[11px] font-bold tracking-[.1em] text-grey uppercase">{home.ticket.topPlace}</dt>
          <dd className="flex items-center justify-between gap-2">
            {/* Just the name, like the design (keeps the ticket short) */}
            <span>{stop.topPlace ? stop.topPlace.title : home.ticket.none}</span>
            {stop.topPlace && <SaveButton placeId={stop.topPlace.id} placeName={stop.topPlace.title} />}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold tracking-[.1em] text-grey uppercase">{home.ticket.nextEvent}</dt>
          <dd>{stop.nextEvent ?? home.ticket.none}</dd>
        </div>
      </dl>

      {/* Dashed "tear here" line with notches, like a train ticket */}
      <div className="relative -mx-4 mt-3 border-t-2 border-dashed border-ink px-4 pt-2.5 before:absolute before:-top-[9px] before:-left-2.5 before:h-4 before:w-4 before:rounded-full before:border-[2.5px] before:border-ink before:bg-cream before:content-[''] after:absolute after:-top-[9px] after:-right-2.5 after:h-4 after:w-4 after:rounded-full after:border-[2.5px] after:border-ink after:bg-cream after:content-['']">
        <div className="flex flex-wrap gap-2">
          {/* Like the design: only show a button if there's something to see */}
          {stop.topPlace && (
            <Button href={`/places?area=${stop.slug}`} variant="outline" size="sm" className="flex-1">
              {home.ticket.seePlaces}
            </Button>
          )}
          {stop.nextEvent && (
            <Button href={`/events?area=${stop.slug}`} variant="outline" size="sm" className="flex-1">
              {home.ticket.seeEvents}
            </Button>
          )}
        </div>
        {/* Everything about this area on one page */}
        <Link href={`/neighbourhoods/${stop.slug}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-verm-dark underline underline-offset-4">
          {home.ticket.explore(stop.shortName)}
        </Link>
      </div>
    </div>
  );
}

/* ---------- The map ---------- */
type MapProps = {
  stops: MapStop[];
  /** Index of the chosen stop: it's highlighted and the train goes there. */
  selected: number;
  onSelect: (index: number) => void;
  /** "Where am I?": the visitor's position and which stop to measure from. */
  you?: { lat: number; lng: number; stopIndex: number } | null;
};

export function MumbaiMap({ stops, selected, onSelect, you = null }: MapProps) {
  const [ticketOpen, setTicketOpen] = useState(false);
  const current = stops[selected];

  // Time of day: the chosen button, and the look actually shown
  // ("auto" follows the real clock, re-checked every minute).
  const [timeMode, setTimeMode] = useState<MapTimeMode>("auto");
  const autoTime = useAutoMapTime();
  const time = timeMode === "auto" ? autoTime : timeMode;

  // A running "Show on map" route: its ticket number (a new number cancels the
  // old route) and the stop it chose last.
  const routeTicket = useRef(0);
  const routeStop = useRef<number | null>(null);
  const cancelRoute = () => {
    routeTicket.current++;
    routeStop.current = null;
  };

  // Picking a stop: highlight it, send the train, open its ticket. Stops a running route.
  const choose = (i: number) => {
    cancelRoute();
    onSelect(i);
    setTicketOpen(true);
  };

  // Close the ticket on Escape (focus goes back to the stop), on a click
  // anywhere outside the ticket or the stops, or when the window resizes.
  useEffect(() => {
    if (!ticketOpen) return;
    const close = () => setTicketOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      document.querySelector<SVGGElement>(`[data-pin="${selected}"]`)?.focus({ preventScroll: true });
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest("[data-ticket],[data-pin]")) close();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", close);
    };
  }, [ticketOpen, selected]);

  /* --- The train ---
     React draws the map; after that, this effect moves the train by changing
     its SVG "transform" directly, 60 times a second, without re-drawing the
     whole map each frame. */
  const mainRail = useRef<SVGPathElement>(null);
  const juhuRail = useRef<SVGPathElement>(null);
  const powaiRail = useRef<SVGPathElement>(null);
  const trainRef = useRef<SVGGElement>(null);
  const trainPos = useRef<RailPos>({ track: "main", l: 0 }); // starts at Colaba, the start of the line
  const layout = useRef<ReturnType<typeof railPositions> | null>(null);
  const firstRun = useRef(true);

  useEffect(() => {
    const train = trainRef.current;
    if (!mainRail.current || !juhuRail.current || !powaiRail.current || !train) return;
    const rails: Rails = { main: mainRail.current, juhu: juhuRail.current, powai: powaiRail.current };
    layout.current ??= railPositions(rails, stops);
    const target = layout.current.stopsOnRails[selected];
    if (!target) return;
    // First time (page load) or "reduce motion" setting: jump straight there.
    const instant = firstRun.current || prefersReducedMotion();
    firstRun.current = false;
    return driveTrain(rails, train, layout.current.junction, trainPos, target, instant);
  }, [selected, stops]);

  /* --- My Local "Show on map": the train drives the saved places, stop by stop ---
     Same steps and timings as the design's runRoute(). */
  const route = useStore(mapRoute);
  useEffect(() => {
    if (!route) return;
    mapRoute.set(null); // take it, so it plays only once
    routeTicket.current++;
    routeStop.current = null;
    const my = routeTicket.current;
    const alive = () => my === routeTicket.current;
    const plan = route.stops
      .map((s) => ({ ...s, index: stops.findIndex((st) => st.slug === s.areaSlug) }))
      .filter((s) => s.index >= 0);

    (async () => {
      const reduce = prefersReducedMotion();
      if (route.fromOtherPage) await wait(reduce ? 200 : ROUTE_AFTER_TAXI);
      if (!alive()) return;
      setTicketOpen(false);
      document.getElementById("home-map")?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      await wait(reduce ? 0 : ROUTE_AFTER_SCROLL);

      for (const stop of plan) {
        if (!alive()) return;
        // How long this leg takes: the train's drive (0.8 to 3.4 s), its bounce, then a pause
        const rails = { main: mainRail.current, juhu: juhuRail.current, powai: powaiRail.current };
        let d = 0;
        if (rails.main && rails.juhu && rails.powai) {
          layout.current ??= railPositions(rails as Rails, stops);
          d = tripLength(trainPos.current, layout.current.stopsOnRails[stop.index], layout.current.junction);
        }
        toast(`${stop.slot}: ${stop.title}`);
        routeStop.current = stop.index;
        onSelect(stop.index);
        await wait(reduce || d < 1 ? ROUTE_PAUSE : Math.min(3400, 800 + d * 6) + ROUTE_BOUNCE + ROUTE_PAUSE);
      }
      if (alive()) routeStop.current = null; // finished
    })();
  }, [route, stops, onSelect]);

  // The stop changed by something else (e.g. the gossip's "Show on map"): stop the route.
  useEffect(() => {
    if (routeStop.current !== null && selected !== routeStop.current) cancelRoute();
  }, [selected]);

  // Leaving the page stops the route too.
  useEffect(() => () => cancelRoute(), []);

  const youSpot = you && stops[you.stopIndex] ? youMarker(stops[you.stopIndex], you) : null;
  const youStop = you ? stops[you.stopIndex]?.mapPosition : undefined;

  const tape = "absolute z-10 h-[22px] w-16 -rotate-[38deg] border border-dashed border-ink/30 bg-tape";

  return (
    <div id="home-map" data-map-time={time} className="relative mx-auto mb-7 w-full max-w-[640px] rounded-[20px] border-[3px] border-indigo bg-indigo shadow-indigo">
      <i className={`${tape} -top-2 -left-5`} />
      <i className={`${tape} -right-5 -bottom-2`} />

      <div className="overflow-hidden rounded-[17px] leading-[0]">
        <svg viewBox="0 0 600 640" role="group" aria-label={home.mapLabel} className="h-auto w-full select-none">
          <defs>
            <linearGradient id="map-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--color-map-sky-1)" }} />
              <stop offset=".55" style={{ stopColor: "var(--color-map-sky-2)" }} />
              <stop offset="1" style={{ stopColor: "var(--color-map-sky-3)" }} />
            </linearGradient>
            <linearGradient id="map-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--color-map-sea-1)" }} />
              <stop offset="1" style={{ stopColor: "var(--color-map-sea-2)" }} />
            </linearGradient>
            <linearGradient id="map-mist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="white" stopOpacity="0" />
              <stop offset="1" stopColor="white" stopOpacity=".9" />
            </linearGradient>
            <pattern id="map-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
              <path d="M2 3H7M1 8H3" className="stroke-map-edge opacity-60" strokeWidth={1.3} strokeLinecap="round" />
            </pattern>
            <clipPath id="map-sky-clip">
              <rect width="600" height="130" />
            </clipPath>
            {/* Cuts a bite out of a circle to make the crescent moon */}
            <mask id="map-moon-mask" maskUnits="userSpaceOnUse" x="-30" y="-30" width="60" height="60">
              <rect x="-30" y="-30" width="60" height="60" fill="white" />
              <circle cx="8" cy="-4" r="14" fill="black" />
            </mask>
          </defs>

          {/* Sea */}
          <rect y="128" width="600" height="512" fill="url(#map-sea)" />
          <g className="fill-none stroke-cream opacity-30" strokeWidth={2}>
            {WAVES.map((d, i) => <path key={i} d={d} />)}
          </g>
          <text x="60" y="420" textAnchor="middle" transform="rotate(-90 60 420)" fontSize="24" letterSpacing="7" className={`${waterLabel} opacity-35`}>ARABIAN SEA</text>
          <text x="180" y="536" textAnchor="middle" fontSize="14" letterSpacing="4" className={`${waterLabel} opacity-40`}>BACK BAY</text>
          <text x="446" y="566" textAnchor="middle" fontSize="14" letterSpacing="4" className={`${waterLabel} opacity-40`}>HARBOUR</text>
          <text transform="translate(522 214) rotate(-90)" textAnchor="middle" fontSize="11" letterSpacing="3" className={`${waterLabel} opacity-40`}>THANE CREEK</text>
          {/* Compass */}
          <g transform="translate(70 606)" className="fill-cream opacity-60">
            <path d="M0-24L5-5L24 0L5 5L0 24L-5 5L-24 0L-5-5Z" />
            <circle r="9" className="fill-none stroke-cream" strokeWidth={2} />
            <text y="-30" textAnchor="middle" fontSize="13" className="font-sans font-bold">N</text>
          </g>
          {/* Sun's (or moon's) reflection on the water: slides to under the sun */}
          <g
            className="stroke-map-sun" strokeWidth={3} strokeLinecap="round"
            style={{ transform: `translateX(${v("reflection-x")})`, opacity: v("reflection-opacity"), transition: "transform 1.6s ease-in-out, opacity 1.2s" }}
          >
            {REFLECTION.map(([y, w], i) => (
              <line key={y} x1={-w} x2={w} y1={y} y2={y} className="animate-twinkle [animation-duration:2.2s]" style={{ animationDelay: `${i * 0.3}s` }} />
            ))}
          </g>

          {/* Land, with shallow water around the coast */}
          <path d={LAND} className="fill-none stroke-map-shallows opacity-15" strokeWidth={70} strokeLinejoin="round" />
          <path d={LAND} className="fill-none stroke-map-shallows opacity-30" strokeWidth={48} strokeLinejoin="round" />
          <path d={LAND} className="fill-none stroke-map-shallows opacity-50" strokeWidth={26} strokeLinejoin="round" />
          <path d={LAND} className="fill-map-land stroke-map-edge" strokeWidth={3} />
          <path d={LAND} fill="url(#map-hatch)" className="pointer-events-none" />
          <path d={LAND} filter="url(#wob)" className="pointer-events-none fill-none stroke-indigo opacity-85" strokeWidth={2.5} strokeLinejoin="round" />

          {/* Sky, stars, clouds, moon and sun */}
          <rect width="600" height="130" fill="url(#map-sky)" />
          <g style={{ opacity: v("stars") }}>
            {STARS.map(([x, y], i) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={i % 3 ? 1.8 : 2.6} className="animate-twinkle fill-cream" style={{ animationDelay: `${(i * 0.37).toFixed(2)}s` }} />
            ))}
          </g>
          {CLOUDS.map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${CLOUD_SIZE[i]})`} className="fill-map-cloud">
              <ellipse rx="24" ry="8" />
              <ellipse cx="14" cy="-6" rx="15" ry="9" />
              <ellipse cx="-12" cy="-5" rx="12" ry="7" />
            </g>
          ))}
          <g transform="translate(90 54)" className="fill-cream" style={{ opacity: v("moon") }}>
            <circle r="42" opacity=".1" />
            <circle r="28" opacity=".12" />
            <circle r="17" mask="url(#map-moon-mask)" />
          </g>
          <g clipPath="url(#map-sky-clip)" className="fill-map-sun">
            <g style={sunStyle}>
              <circle r="72" style={{ opacity: `calc(${v("glow")} * .3)` }} />
              <circle r="46" style={{ opacity: `calc(${v("glow")} * .55)` }} />
              <circle r="26" style={{ transform: `scale(${v("sun-scale")})`, transition: "fill 1.2s, transform 1.2s" }} />
            </g>
          </g>
          <rect y="96" width="600" height="34" fill="url(#map-mist)" style={{ opacity: v("mist") }} />
          <path d="M0 130H600" className="stroke-indigo" strokeWidth={3} />

          {/* Park, lake, roads and walking trails */}
          <ellipse cx="320" cy="178" rx="56" ry="24" className="fill-olive" />
          <ellipse cx="440" cy="258" rx="24" ry="13" className="fill-map-sea-1 stroke-map-land" strokeWidth={3} />
          {ROADS.map((d) => <path key={d} d={d} className="fill-none stroke-gold" strokeWidth={7} strokeLinecap="round" />)}
          <ellipse cx="330" cy="302" rx="30" ry="17" className="fill-olive opacity-35" />
          <ellipse cx="205" cy="232" rx="12" ry="7" className="fill-olive opacity-35" />
          {TRAILS.map((p, i) => (
            <path key={i} d={smooth(p)} className="fill-none stroke-map-trail opacity-80" strokeWidth={2.2} strokeDasharray=".1 7" strokeLinecap="round" />
          ))}

          {/* Bandra-Worli Sea Link */}
          <path d="M174 330Q148 395 216 446" className="fill-none stroke-ink" strokeWidth={6} />
          <path d="M174 330Q148 395 216 446" className="fill-none stroke-cream" strokeWidth={2} strokeDasharray="6 5" />
          <path d="M171 392V360M171 362L151 384M171 362L192 402" className="fill-none stroke-ink" strokeWidth={2.5} strokeLinecap="round" />

          {/* Buildings, palms, boats */}
          {BUILDINGS.map(({ x, y, blocks }) =>
            blocks.map(([dx, w, h]) => (
              <g key={`${x}-${y}-${dx}`}>
                <path d={`M${x + dx + w} ${y}L${x + dx + w + h * 0.8} ${y + 4}`} className="fill-none stroke-ink" strokeWidth={5} strokeLinecap="round" style={shade} />
                <rect x={x + dx} y={y - h} width={w} height={h} className="fill-map-building stroke-ink" strokeWidth={1.5} />
                {/* windows: light up at night */}
                <rect x={x + dx + 2} y={y - h + 4} width="3" height="3" className="fill-gold" style={{ opacity: v("windows") }} />
                <rect x={x + dx + w - 5} y={y - h + 10} width="3" height="3" className="fill-gold" style={{ opacity: v("windows") }} />
              </g>
            )),
          )}
          {PALMS.map(([x, y, s]) => <Palm key={`${x}-${y}`} x={x} y={y} s={s} />)}
          {BOATS.map(([x, y, c]) => <Boat key={`${x}-${y}`} x={x} y={y} color={c} />)}

          {/* Evening/night light washed over the land */}
          <path d={LAND} className="pointer-events-none fill-map-tint" style={{ opacity: v("tint-opacity") }} />

          {/* Railway lines */}
          <path ref={mainRail} data-rail="main" d={RAIL} className="fill-none stroke-verm" strokeWidth={3} strokeLinecap="round" />
          <path ref={powaiRail} data-rail="branch" d={RAIL_POWAI} className="fill-none stroke-verm" strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
          <path ref={juhuRail} data-rail="branch" d={RAIL_JUHU} className="fill-none stroke-verm" strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />

          {/* "Where am I?": dotted line from you to the gossip's stop */}
          {youSpot && youStop && (
            <line x1={youSpot.px} y1={youSpot.py} x2={youStop.x} y2={youStop.y} className="stroke-verm" strokeWidth={3.5} strokeDasharray="1 9" strokeLinecap="round" />
          )}

          {/* The 8 stops: click, tap, or Tab + Enter to open a ticket */}
          {stops.map((stop, i) => {
            const { x, y, labelSide } = stop.mapPosition;
            const width = stop.shortName.length * 11.4 + 30;
            const labelX = labelSide === "left" ? x - 14 - width : x + 14;
            const on = i === selected;
            return (
              <g
                key={stop.slug}
                data-pin={i}
                role="button"
                tabIndex={0}
                aria-label={stop.name}
                aria-pressed={on}
                onClick={() => choose(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(i);
                  }
                }}
                className="group cursor-pointer outline-none"
              >
                <circle cx={x} cy={y} r="24" fill="transparent" />
                <rect
                  x={labelX} y={y - 17} width={width} height="34" rx="17" strokeWidth={2.5}
                  className={`stroke-indigo transition-colors group-hover:fill-verm group-focus-visible:stroke-gold group-focus-visible:stroke-[5] ${on ? "fill-verm" : "fill-paper"}`}
                />
                <text
                  x={labelX + width / 2} y={y + 7.5} textAnchor="middle" fontSize="21"
                  className={`pointer-events-none font-sans font-bold transition-colors group-hover:fill-white ${on ? "fill-white" : "fill-night"}`}
                >
                  {stop.shortName}
                </text>
                <circle
                  cx={x} cy={y} r="8" strokeWidth={4}
                  className={`group-hover:fill-verm group-hover:stroke-paper ${on ? "fill-verm stroke-paper" : "fill-paper stroke-verm"} ${
                    time === "night" ? "drop-shadow-[0_0_5px_var(--color-gold)]" : "" // dots glow at night
                  }`}
                />
              </g>
            );
          })}

          {/* The train. Starts at Colaba (start of the line); the effect above moves it. */}
          <g ref={trainRef} transform="translate(268 590) rotate(-90)" className="pointer-events-none">
            {/* headlight beam + lamp (night only) */}
            <path d="M16-4L40-10V10L16 4Z" className="fill-gold" fillOpacity=".4" style={{ opacity: v("lamp") }} />
            <circle cx="15" r="3" className="fill-gold" style={{ opacity: v("lamp") }} />
            <rect x="-14" y="-5" width="28" height="10" rx="3" className="fill-verm stroke-cream" strokeWidth={2} />
            <path d="M-8 0h4M-1 0h4M6 0h4" className="stroke-cream" strokeWidth={3} />
          </g>

          {/* "Where am I?": the you-are-here person + label */}
          {youSpot && (
            <g className="pointer-events-none">
              <g transform={`translate(${youSpot.px} ${youSpot.py})`} className="fill-indigo">
                <circle r="13" className="animate-pulse-ring [transform-box:fill-box] [transform-origin:center]" />
                {youSpot.far && <path d="M0-28L-7-19H7Z" transform={`rotate(${youSpot.arrow})`} />}
                <circle cy="-10" r="6.5" className="stroke-cream" strokeWidth={2.5} />
                <path d="M-10 9Q-10-2 0-2Q10-2 10 9Z" className="stroke-cream" strokeWidth={2.5} />
              </g>
              <text
                x={youSpot.labelX} y={youSpot.labelY} textAnchor="middle" fontSize="20" strokeWidth={5}
                className="fill-indigo stroke-cream font-sans font-bold [paint-order:stroke]"
              >
                {youSpot.label}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Time-of-day switch */}
      <div
        role="group"
        data-time-switch
        aria-label={home.timeOfDay.label}
        className="absolute -bottom-[22px] left-1/2 z-10 flex -translate-x-1/2 rounded-full border-[3px] border-indigo bg-paper p-[3px] shadow-[3px_3px_0_var(--color-indigo)]"
      >
        {MAP_TIME_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={mode === timeMode}
            onClick={() => setTimeMode(mode)}
            className={`cursor-pointer rounded-full px-2.5 py-1.5 text-[13px] font-bold sm:px-3.5 ${
              mode === timeMode ? "bg-verm-strong text-white shadow-[0_0_0_2px_var(--color-indigo)]" : "text-indigo"
            }`}
          >
            {home.timeOfDay.modes[mode]}
          </button>
        ))}
      </div>

      {ticketOpen && current && (
        <Ticket
          stop={current}
          onClose={() => {
            setTicketOpen(false);
            document.querySelector<SVGGElement>(`[data-pin="${selected}"]`)?.focus({ preventScroll: true });
          }}
        />
      )}
    </div>
  );
}
