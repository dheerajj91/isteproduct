/*
  NEIGHBOURHOOD DESIGN DATA
  -------------------------
  The database (table "areas") holds each area's name, slug, description and
  order, and editors can change those in the CMS. These extra details belong
  to the v29 design (the hand-drawn map), so they live here, matched by slug:

    shortName    label next to the map dot
    nameMarathi  name in Marathi
    region       e.g. "South Mumbai"
    coordinates  real-world position (used for "distance from you")
    mapPosition  position on the 600 x 640 map drawing, and which side the label sits

  An area that exists in the database but has no entry here is not shown on
  the map (there is no spot for it on the drawing). Add an entry to show it.
  Read areas through getNeighbourhoods() in src/lib/data.ts, never directly.
*/
import type { Neighbourhood } from "@/lib/types";

export type NeighbourhoodDesign = Pick<
  Neighbourhood,
  "shortName" | "nameMarathi" | "region" | "coordinates" | "mapPosition"
>;

export const neighbourhoodDesign: Record<string, NeighbourhoodDesign> = {
  colaba: {
    shortName: "Colaba",
    nameMarathi: "कुलाबा",
    region: "South Mumbai",
    coordinates: { lat: 18.9067, lng: 72.8147 },
    mapPosition: { x: 268, y: 590, labelSide: "right" },
  },
  "fort-kala-ghoda": {
    shortName: "Kala Ghoda",
    nameMarathi: "फोर्ट / काला घोडा",
    region: "South Mumbai",
    coordinates: { lat: 18.9285, lng: 72.8312 },
    mapPosition: { x: 262, y: 540, labelSide: "right" },
  },
  bandra: {
    shortName: "Bandra",
    nameMarathi: "वांद्रे",
    region: "Western suburbs",
    coordinates: { lat: 19.0596, lng: 72.8295 },
    mapPosition: { x: 212, y: 340, labelSide: "right" },
  },
  juhu: {
    shortName: "Juhu",
    nameMarathi: "जुहू",
    region: "Western suburbs",
    coordinates: { lat: 19.0988, lng: 72.8267 },
    mapPosition: { x: 180, y: 285, labelSide: "left" },
  },
  andheri: {
    shortName: "Andheri",
    nameMarathi: "अंधेरी",
    region: "Western suburbs",
    coordinates: { lat: 19.1197, lng: 72.8464 },
    mapPosition: { x: 240, y: 260, labelSide: "right" },
  },
  dadar: {
    shortName: "Dadar",
    nameMarathi: "दादर",
    region: "Central Mumbai",
    coordinates: { lat: 19.0178, lng: 72.8478 },
    mapPosition: { x: 242, y: 410, labelSide: "right" },
  },
  "lower-parel": {
    shortName: "Lower Parel",
    nameMarathi: "लोअर परेल",
    region: "Central Mumbai",
    coordinates: { lat: 18.9953, lng: 72.8301 },
    mapPosition: { x: 250, y: 470, labelSide: "right" },
  },
  powai: {
    shortName: "Powai",
    nameMarathi: "पवई",
    region: "Northeast Mumbai",
    coordinates: { lat: 19.1176, lng: 72.906 },
    mapPosition: { x: 400, y: 215, labelSide: "right" },
  },
};
