/*
  Stand-in for a photo until real images exist (the design has none yet).
  A small drawn city scene; `variant` changes the colours so cards
  next to each other don't look identical.
  When a real image arrives, the card shows <Image> instead of this.
*/
const scenes = [
  { sky: "fill-gold", sun: "fill-verm", sea: "fill-indigo", city: "fill-night" }, // sunset
  { sky: "fill-map-sky-1", sun: "fill-gold", sea: "fill-map-sea-1", city: "fill-olive-dark" }, // morning
  { sky: "fill-indigo", sun: "fill-cream", sea: "fill-night", city: "fill-ink" }, // night
];

export function PicturePlaceholder({ variant = 0, className = "" }: { variant?: number; className?: string }) {
  const s = scenes[variant % scenes.length];
  return (
    <div className={`overflow-hidden rounded-xl ${className}`}>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Picture coming soon" className="h-full w-full">
        <rect width="400" height="240" className={s.sky} />
        <circle cx="300" cy="120" r="38" className={s.sun} />
        <path d="M0 150h30v-50h24v30h20v-70h30v90h18v-40h26v40h22v-60h28v60h20v-30h24v30h30v-45h26v45h40v-20h22v20h40v90H0Z" className={s.city} />
        <rect y="170" width="400" height="70" className={s.sea} />
        <path d="M20 195q10-8 20 0t20 0M150 215q10-8 20 0t20 0M290 192q10-8 20 0t20 0" className="fill-none stroke-cream opacity-50" strokeWidth={3} strokeLinecap="round" />
      </svg>
    </div>
  );
}
