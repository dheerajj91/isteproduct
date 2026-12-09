"use client";
import { createContext, useContext, type ReactNode } from "react";

/*
  The stations (neighbourhoods) in map order, shared with every passport
  piece: a stamp shows its station's short name, and its colour and tilt
  come from the station's position, like the design.
  The layout loads them once (through getNeighbourhoods()) and puts them here.
*/

export type Station = { slug: string; shortName: string };

const StationsContext = createContext<Station[]>([]);

export function StationsProvider({ stations, children }: { stations: Station[]; children: ReactNode }) {
  return <StationsContext.Provider value={stations}>{children}</StationsContext.Provider>;
}

/** All stations, in map order. */
export const useStations = () => useContext(StationsContext);

/** One station and its position (index), or null if unknown. */
export function useStation(slug: string) {
  const stations = useStations();
  const index = stations.findIndex((s) => s.slug === slug);
  return index < 0 ? null : { ...stations[index], index };
}
