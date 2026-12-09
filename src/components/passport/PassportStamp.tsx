import { passport } from "@/content/site";

// The design's 3 ink colours, taking turns by station: vermilion, indigo, olive.
const INK = ["text-verm", "text-indigo", "text-olive"];

/**
 * The round ink stamp: "MUMBAI LOCAL · <station> · PASSPORT" (design v16, stampSVG()).
 * index = the station's position on the line: it picks the ink colour and the tilt.
 * isNew = just stamped: it lands with a "thunk".
 */
export function PassportStamp({ label, index, isNew = false, className = "" }: { label: string; index: number; isNew?: boolean; className?: string }) {
  const tilt = ((index * 37) % 19) - 9; // -9 to +9 degrees, always the same for a station
  const size = Math.min(15, Math.floor(74 / (label.length * 0.58))); // long names get smaller
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`block ${INK[index % 3]} ${isNew ? "animate-thunk" : ""} ${className}`}>
      <g filter="url(#wob)" transform={`rotate(${tilt} 50 50)`} stroke="currentColor" fill="currentColor" textAnchor="middle">
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="4" />
        <circle cx="50" cy="50" r="37" fill="none" strokeWidth="1.5" />
        <text x="50" y="34" fontSize="7.5" fontWeight="700" letterSpacing="1" stroke="none" className="font-sans">{passport.stampTop}</text>
        <text x="50" y={50 + size * 0.35} fontSize={size} fontWeight="700" stroke="none" className="font-display">{label}</text>
        <text x="50" y="72" fontSize="7" fontWeight="700" letterSpacing="1.5" stroke="none" className="font-sans">{passport.stampBottom}</text>
      </g>
    </svg>
  );
}
