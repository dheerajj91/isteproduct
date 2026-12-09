/** Distance in km between two points on Earth ("haversine" formula). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "2.4" under 10 km, whole numbers above (like the design). */
export const formatKm = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));

/** Rough travel time, same rules as the design. */
export function travelTime(d: number) {
  if (d < 2) return `about ${Math.max(1, Math.round((d / 4.8) * 60))} min on foot`;
  if (d < 60) return `about ${Math.round((d / 22) * 60 + 8)} min by local or cab`;
  return "a proper trip away";
}
