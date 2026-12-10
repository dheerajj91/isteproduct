import Image from "next/image";

/*
  The picture at the top of a card or page.
  - With `src` (an image uploaded in the CMS): shows that photo, cropped to fill
    the box, lazy-loaded and resized by next/image.
  - Without: a small drawn city scene stands in (the design has no photos).
    `variant` changes its colours so cards next to each other don't look identical.
*/
const scenes = [
  { sky: "fill-gold", sun: "fill-verm", sea: "fill-indigo", city: "fill-night" }, // sunset
  { sky: "fill-map-sky-1", sun: "fill-gold", sea: "fill-map-sea-1", city: "fill-olive-dark" }, // morning
  { sky: "fill-indigo", sun: "fill-cream", sea: "fill-night", city: "fill-ink" }, // night
];

/** On a local Supabase (127.0.0.1) the image optimiser refuses to fetch, on purpose, so show the file as it is. */
const isLocal = (src: string) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(src);

export function PicturePlaceholder({
  variant = 0,
  className = "",
  src = null,
  alt = "",
  sizes = "(min-width: 768px) 50vw, 100vw",
  priority = false,
}: {
  variant?: number;
  className?: string;
  /** Image URL from the database (null = draw the scene). */
  src?: string | null;
  /** Describes the photo for screen readers. Empty = decorative. */
  alt?: string;
  /** How wide the image is shown, so the browser picks a small enough file. */
  sizes?: string;
  /** true for the big picture at the top of a page (loads first). */
  priority?: boolean;
}) {
  if (src) {
    return (
      <div className={`relative overflow-hidden rounded-xl bg-cream ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={isLocal(src)} className="object-cover" />
      </div>
    );
  }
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
