"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { PassportPlace } from "@/lib/passport";

/*
  What every passport piece needs to know, shared once from the layout
  (loaded through getNeighbourhoods() and getPlaces()):
  - the stations (neighbourhoods) in map order: a stamp shows its station's
    short name, and its colour and tilt come from the station's position;
  - the places, so the badge rules can count cafes, open-late places, etc.
*/

export type Station = { slug: string; shortName: string };

const PassportContext = createContext<{ stations: Station[]; places: PassportPlace[] }>({ stations: [], places: [] });

export function StationsProvider({ stations, places, children }: { stations: Station[]; places: PassportPlace[]; children: ReactNode }) {
  return <PassportContext.Provider value={{ stations, places }}>{children}</PassportContext.Provider>;
}

/** All stations, in map order. */
export const useStations = () => useContext(PassportContext).stations;

/** All places, with what the badge rules need. */
export const usePassportPlaces = () => useContext(PassportContext).places;

/** One station and its position (index), or null if unknown. */
export function useStation(slug: string) {
  const stations = useStations();
  const index = stations.findIndex((s) => s.slug === slug);
  return index < 0 ? null : { ...stations[index], index };
}
