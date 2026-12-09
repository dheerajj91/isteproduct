/*
  Hand-drawn doodle icons from the design.

  <DoodleDefs /> holds all the drawings once (it lives in the root layout).
  <Doodle name="star" /> then shows one of them anywhere on the site.
  Colour: doodles use the current text colour, so change it with a
  Tailwind class, e.g. <Doodle name="star" className="text-olive" />.
*/

const doodles = {
  star: { viewBox: "0 0 64 64" },
  squiggle: { viewBox: "0 0 120 24" },
  arrow: { viewBox: "0 0 120 60" },
  vadapav: { viewBox: "0 0 64 64" },
  chai: { viewBox: "0 0 64 64" },
  auto: { viewBox: "0 0 80 60" },
  taxi: { viewBox: "0 0 80 60" },
  tiffin: { viewBox: "0 0 64 64" },
  map: { viewBox: "0 0 64 64" },
};

export type DoodleName = keyof typeof doodles;

type DoodleProps = {
  name: DoodleName;
  className?: string;
  /** Fill the shape with marigold (like the gold stars in the design). */
  filled?: boolean;
};

export function Doodle({ name, className = "h-11 w-11", filled = false }: DoodleProps) {
  return (
    <svg
      viewBox={doodles[name].viewBox}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 stroke-current stroke-[2.5] ${filled ? "fill-gold" : "fill-none"} ${className}`}
    >
      <use href={`#d-${name}`} />
    </svg>
  );
}

/** The drawings themselves. Rendered once, invisibly, in the layout. */
export function DoodleDefs() {
  // Colours inside a few drawings come from the design tokens in globals.css.
  const c = (token: string) => ({ fill: `var(--color-${token})` });
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {/* "wob" makes straight lines look hand-drawn */}
        <filter id="wob">
          <feTurbulence baseFrequency=".04" numOctaves={2} seed={4} />
          <feDisplacementMap in="SourceGraphic" scale={3} />
        </filter>
        <symbol id="d-star" viewBox="0 0 64 64">
          <g filter="url(#wob)">
            <path d="M32 6C34 24 40 30 58 32C40 34 34 40 32 58C30 40 24 34 6 32C24 30 30 24 32 6Z" />
          </g>
        </symbol>
        <symbol id="d-squiggle" viewBox="0 0 120 24">
          <g filter="url(#wob)">
            <path d="M4 14q10-14 20 0t20 0t20 0t20 0t20 0" />
          </g>
        </symbol>
        <symbol id="d-arrow" viewBox="0 0 120 60">
          <g filter="url(#wob)">
            <path d="M6 40C30 6 74 6 106 34M92 22L107 34L88 42" />
          </g>
        </symbol>
        <symbol id="d-vadapav" viewBox="0 0 64 64">
          <g filter="url(#wob)">
            <path d="M8 34Q10 12 32 12Q54 12 56 34ZM10 41H54L50 55Q32 59 14 55ZM24 37a8 8 0 1 0 16 0M44 12q8-6 13-2" />
          </g>
        </symbol>
        <symbol id="d-chai" viewBox="0 0 64 64">
          <g filter="url(#wob)">
            <path d="M20 16H44L40 52Q32 57 24 52ZM22 28H42M12 58H52M27 11q-4-4 0-8M37 11q-4-4 0-8" />
          </g>
        </symbol>
        <symbol id="d-auto" viewBox="0 0 80 60">
          <g filter="url(#wob)">
            <path d="M8 40V22Q8 10 22 10H52L68 30V40ZM22 17H46L57 30H22ZM68 34h7M4 40h5" />
            <circle cx="20" cy="46" r="7" />
            <circle cx="58" cy="46" r="7" />
          </g>
        </symbol>
        <symbol id="d-taxi" viewBox="0 0 80 60">
          <g filter="url(#wob)">
            <path d="M6 44V32Q6 27 13 26L24 14H54L66 26Q75 27 75 33V44Z" style={c("taxi")} />
            <path d="M27 18H51L60 26H19Z" style={c("paper")} />
            <path d="M6 36H75V44H6Z" style={c("ink")} />
            <path d="M33 7H47V14H33Z" style={c("paper")} />
            <circle cx="22" cy="46" r="7.5" style={c("paper")} />
            <circle cx="60" cy="46" r="7.5" style={c("paper")} />
          </g>
        </symbol>
        <symbol id="d-tiffin" viewBox="0 0 64 64">
          <g filter="url(#wob)">
            <rect x="14" y="44" width="36" height="14" rx="4" style={c("verm")} />
            <rect x="14" y="30" width="36" height="14" rx="4" style={c("cream")} />
            <rect x="14" y="16" width="36" height="14" rx="4" style={c("gold")} />
            <path d="M11 14V60M53 14V60M19 14Q32-2 45 14" />
          </g>
        </symbol>
        {/* New for "Interactive Map" (not in design v16): a folded paper map */}
        <symbol id="d-map" viewBox="0 0 64 64">
          <g filter="url(#wob)">
            <path d="M8 16L24 10L40 16L56 10V50L40 56L24 50L8 56Z" style={c("cream")} />
            <path d="M24 10V50M40 16V56" />
            <circle cx="32" cy="32" r="4" style={c("verm")} />
          </g>
        </symbol>
      </defs>
    </svg>
  );
}
