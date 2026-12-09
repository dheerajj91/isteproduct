"use client";
/*
  The map and the gossip card, side by side in the hero.
  They share two things, so this component holds them:
  - which stop is chosen (the gossip's "Show on map" chooses one too)
  - where the visitor is (from "Where am I?")
  It returns two pieces that sit directly in Hero's grid.
*/
import { useEffect, useRef, useState } from "react";
import { home } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Doodle } from "@/components/ui/Doodle";
import { prefersReducedMotion } from "@/lib/browser-store";
import { distanceKm, formatKm, travelTime } from "@/lib/geo";
import { MumbaiMap, type MapStop } from "./MumbaiMap";

type Position = { lat: number; lng: number };
const ROTATE_EVERY_MS = 6000; // same as the design

export function MapAndGossip({ stops }: { stops: MapStop[] }) {
  const g = home.gossip;
  // Only keep gossip whose stop exists in the data.
  const messages = g.messages
    .map((m) => ({ ...m, stopIndex: stops.findIndex((s) => s.slug === m.stop) }))
    .filter((m) => m.stopIndex >= 0);

  const [selected, setSelected] = useState(0); // Colaba, like the design
  const [gossipIndex, setGossipIndex] = useState(0);
  const [me, setMe] = useState<Position | null>(null);
  const [askStation, setAskStation] = useState(false);
  const nearRef = useRef<HTMLSelectElement>(null);
  const paused = useRef(false); // true while the mouse or keyboard is on the card

  const msg = messages[gossipIndex % messages.length];

  // Rotate the gossip every 6 s, unless paused or the tab is hidden.
  // "Reduce motion" on: no automatic changes (you can still pick a stop on the map).
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => {
      if (!paused.current && !document.hidden) setGossipIndex((i) => (i + 1) % messages.length);
    }, ROTATE_EVERY_MS);
    return () => clearInterval(id);
  }, [messages.length]);

  // Focus the station dropdown when it appears.
  useEffect(() => {
    if (askStation) nearRef.current?.focus();
  }, [askStation]);

  const showOnMap = () => {
    if (!msg) return;
    setSelected(msg.stopIndex);
    document.getElementById("home-map")?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  // "Where am I?": ask the browser for your location. If there's no
  // location (refused, unavailable or timed out), ask for a station instead.
  const whereAmI = () => {
    if (!navigator.geolocation) return setAskStation(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
        setAskStation(false);
      },
      () => setAskStation(true),
      { timeout: 10000, maximumAge: 60000 },
    );
  };

  const target = msg ? stops[msg.stopIndex] : null;
  const km = me && target ? distanceKm(me, target.coordinates) : null;

  return (
    <>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <MumbaiMap
          stops={stops}
          selected={selected}
          onSelect={setSelected}
          you={me && msg ? { ...me, stopIndex: msg.stopIndex } : null}
        />
      </div>

      <Card
        variant="poster"
        as="div"
        className="-rotate-[.5deg] transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-0 hover:animate-wiggle lg:col-start-1 lg:row-start-2"
      >
        <div
          onMouseEnter={() => (paused.current = true)}
          onMouseLeave={() => (paused.current = false)}
          onFocus={() => (paused.current = true)}
          onBlur={() => (paused.current = false)}
        >
          <p className="flex items-center gap-2.5 text-xs font-bold tracking-[.14em] text-verm-dark">
            <Doodle name="star" filled className="h-7 w-7 text-ink" />
            {g.kicker}
          </p>
          <p aria-live="off" className="mt-2 mb-3.5 font-display text-[clamp(18px,2vw,24px)] leading-[1.25] font-bold text-indigo">
            {msg && `Spotted: ${msg.text}.`}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={showOnMap}>{g.showOnMap}</Button>
            <Button size="sm" onClick={whereAmI}>{g.whereAmI}</Button>
            {askStation && (
              <label className="flex items-center gap-2">
                {g.nearLabel}
                <select
                  ref={nearRef}
                  defaultValue=""
                  onChange={(e) => {
                    const stop = stops[Number(e.target.value)];
                    if (e.target.value !== "" && stop) setMe(stop.coordinates);
                  }}
                  className="rounded-lg border-2 border-indigo bg-cream px-3 py-2 text-[15px] text-ink"
                >
                  <option value="">{g.nearPlaceholder}</option>
                  {stops.map((s, i) => <option key={s.slug} value={i}>{s.name}</option>)}
                </select>
              </label>
            )}
          </div>

          {km !== null && msg && (
            <div className="mt-3.5">
              <p className="font-bold">
                You&apos;re {formatKm(km)} km from this {msg.noun}
                <small className="block font-normal text-grey">{travelTime(km)}</small>
              </p>
              <small className="block text-grey">{g.privacy}</small>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
