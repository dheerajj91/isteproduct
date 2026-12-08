"use client";
// Runs in the browser: it remembers which stop is selected.

import { useEffect, useState } from "react";
import { home } from "@/content/site";
import { Button } from "@/components/ui/Button";
import type { Neighbourhood } from "@/lib/types";

/*
  The hand-drawn map of Mumbai from the design (v16), "sunrise" look.
  The drawing is 600 x 640 units. Each neighbourhood's dot position comes
  from the data (neighbourhood.mapPosition), so stops are not hard-coded here.
  Not yet built (later step): moving sun, travelling train, sunset/night.
*/

/** One stop on the map, plus the info its "ticket" shows. */
export type MapStop = Pick<
  Neighbourhood,
  "slug" | "name" | "shortName" | "nameMarathi" | "region" | "description" | "mapPosition"
> & {
  topPlace: string | null;
  nextEvent: string | null;
};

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

const waterLabel = "font-display italic font-bold fill-cream";

/* ---------- Small drawing pieces ---------- */
function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M2 0L-30 6" className="fill-none stroke-ink opacity-15" strokeWidth={5} strokeLinecap="round" />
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
  const { x, y } = stop.mapPosition;
  // On tablets/laptops: float next to the pin, on whichever side has room.
  // On phones: slide up from the bottom of the screen instead (see classes).
  const side = x < 300 ? { left: `calc(${(x / 600) * 100}% + 24px)` } : { right: `calc(${100 - (x / 600) * 100}% + 24px)` };
  const vertical = y > 400 ? { bottom: `${100 - (y / 640) * 100}%` } : { top: `${(y / 640) * 100}%` };

  return (
    <div
      role="dialog"
      aria-labelledby="ticket-title"
      style={{ ...side, ...vertical }}
      className="fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-auto rounded-t-[18px] border-[2.5px] border-ink bg-paper px-4 pt-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] text-ink shadow-sticker-lg max-sm:top-auto! max-sm:right-0! max-sm:bottom-0! max-sm:left-0! sm:absolute sm:inset-x-auto sm:bottom-auto sm:w-[300px] sm:rounded-[10px] sm:pb-3"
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
          <dd>{stop.topPlace ?? home.ticket.none}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold tracking-[.1em] text-grey uppercase">{home.ticket.nextEvent}</dt>
          <dd>{stop.nextEvent ?? home.ticket.none}</dd>
        </div>
      </dl>

      {/* Dashed "tear here" line with notches, like a train ticket */}
      <div className="relative -mx-4 mt-3 border-t-2 border-dashed border-ink px-4 pt-2.5 before:absolute before:-top-[9px] before:-left-2.5 before:h-4 before:w-4 before:rounded-full before:border-[2.5px] before:border-ink before:bg-cream before:content-[''] after:absolute after:-top-[9px] after:-right-2.5 after:h-4 after:w-4 after:rounded-full after:border-[2.5px] after:border-ink after:bg-cream after:content-['']">
        <div className="flex flex-wrap gap-2">
          <Button href={`/places?area=${stop.slug}`} variant="outline" size="sm" className="flex-1">
            {home.ticket.seePlaces}
          </Button>
          <Button href={`/events?area=${stop.slug}`} variant="outline" size="sm" className="flex-1">
            {home.ticket.seeEvents}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- The map ---------- */
export function MumbaiMap({ stops }: { stops: MapStop[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = stops.find((s) => s.slug === selected) ?? null;

  // Escape closes the ticket.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  // The train waits at the chosen stop (or the first stop). It will move along the rails later.
  const trainAt = (current ?? stops[0])?.mapPosition ?? { x: 268, y: 590 };

  const tape = "absolute z-10 h-[22px] w-16 -rotate-[38deg] border border-dashed border-ink/30 bg-tape";

  return (
    <div className="relative mx-auto mb-7 w-full max-w-[640px] rounded-[20px] border-[3px] border-indigo bg-indigo shadow-indigo">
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
          {/* Sun's reflection on the water */}
          <g transform="translate(525 0)" className="stroke-gold opacity-55" strokeWidth={3} strokeLinecap="round">
            {REFLECTION.map(([y, w]) => <line key={y} x1={-w} x2={w} y1={y} y2={y} />)}
          </g>

          {/* Land, with shallow water around the coast */}
          <path d={LAND} className="fill-none stroke-map-shallows opacity-15" strokeWidth={70} strokeLinejoin="round" />
          <path d={LAND} className="fill-none stroke-map-shallows opacity-30" strokeWidth={48} strokeLinejoin="round" />
          <path d={LAND} className="fill-none stroke-map-shallows opacity-50" strokeWidth={26} strokeLinejoin="round" />
          <path d={LAND} className="fill-map-land stroke-map-edge" strokeWidth={3} />
          <path d={LAND} fill="url(#map-hatch)" className="pointer-events-none" />
          <path d={LAND} filter="url(#wob)" className="pointer-events-none fill-none stroke-indigo opacity-85" strokeWidth={2.5} strokeLinejoin="round" />

          {/* Sky, clouds and the sunrise sun */}
          <rect width="600" height="130" fill="url(#map-sky)" />
          {CLOUDS.map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${CLOUD_SIZE[i]})`} className="fill-map-cloud">
              <ellipse rx="24" ry="8" />
              <ellipse cx="14" cy="-6" rx="15" ry="9" />
              <ellipse cx="-12" cy="-5" rx="12" ry="7" />
            </g>
          ))}
          <g clipPath="url(#map-sky-clip)" className="fill-gold">
            <g transform="translate(535 116)">
              <circle r="72" opacity=".18" />
              <circle r="46" opacity=".33" />
              <circle r="26" />
            </g>
          </g>
          <rect y="96" width="600" height="34" fill="url(#map-mist)" opacity=".45" />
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
                <path d={`M${x + dx} ${y}L${x + dx - h * 0.8} ${y + 4}`} className="fill-none stroke-ink opacity-15" strokeWidth={5} strokeLinecap="round" />
                <rect x={x + dx} y={y - h} width={w} height={h} className="fill-map-building stroke-ink" strokeWidth={1.5} />
              </g>
            )),
          )}
          {PALMS.map(([x, y, s]) => <Palm key={`${x}-${y}`} x={x} y={y} s={s} />)}
          {BOATS.map(([x, y, c]) => <Boat key={`${x}-${y}`} x={x} y={y} color={c} />)}

          {/* Railway lines */}
          <path d={RAIL} className="fill-none stroke-verm" strokeWidth={3} strokeLinecap="round" />
          <path d={RAIL_POWAI} className="fill-none stroke-verm" strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
          <path d={RAIL_JUHU} className="fill-none stroke-verm" strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />

          {/* The 8 stops: click, tap, or Tab + Enter to open a ticket */}
          {stops.map((stop) => {
            const { x, y, labelSide } = stop.mapPosition;
            const width = stop.shortName.length * 11.4 + 30;
            const labelX = labelSide === "left" ? x - 14 - width : x + 14;
            const on = stop.slug === selected;
            const choose = () => setSelected(on ? null : stop.slug);
            return (
              <g
                key={stop.slug}
                role="button"
                tabIndex={0}
                aria-label={stop.name}
                aria-pressed={on}
                onClick={choose}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose();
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
                  className={`group-hover:fill-verm group-hover:stroke-paper ${on ? "fill-verm stroke-paper" : "fill-paper stroke-verm"}`}
                />
              </g>
            );
          })}

          {/* The train (parked for now) */}
          <g transform={`translate(${trainAt.x} ${trainAt.y}) rotate(-80)`} className="pointer-events-none">
            <rect x="-14" y="-5" width="28" height="10" rx="3" className="fill-verm stroke-cream" strokeWidth={2} />
            <path d="M-8 0h4M-1 0h4M6 0h4" className="stroke-cream" strokeWidth={3} />
          </g>
        </svg>
      </div>

      {/* Time-of-day switch: looks right now, will work in a later step */}
      <div
        role="group"
        aria-label="Time of day on the map"
        className="absolute -bottom-[22px] left-1/2 z-10 flex -translate-x-1/2 rounded-full border-[3px] border-indigo bg-paper p-[3px] shadow-[3px_3px_0_var(--color-indigo)]"
      >
        {home.timeOfDay.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={i === 0}
            title={i === 0 ? undefined : "Coming soon"}
            className={`cursor-pointer rounded-full px-2.5 py-1.5 text-[13px] font-bold sm:px-3.5 ${
              i === 0 ? "bg-verm text-white shadow-[0_0_0_2px_var(--color-indigo)]" : "text-indigo"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {current && <Ticket stop={current} onClose={() => setSelected(null)} />}
    </div>
  );
}
