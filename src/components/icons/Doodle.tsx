/*
 * Hand-drawn doodle icons from the prototype.
 *
 * <DoodleSprite /> is rendered once in the root layout and defines the shared
 * "wobble" filter plus one <symbol> per doodle. <Doodle name="..." /> draws a
 * symbol by reference, inheriting colour from `currentColor`.
 *
 * To add a doodle: add its symbol to DOODLES and use it by name.
 */

const DOODLES = {
  star: {
    viewBox: "0 0 64 64",
    body: <path d="M32 6C34 24 40 30 58 32C40 34 34 40 32 58C30 40 24 34 6 32C24 30 30 24 32 6Z" />,
  },
  auto: {
    viewBox: "0 0 80 60",
    body: (
      <>
        <path d="M8 40V22Q8 10 22 10H52L68 30V40ZM22 17H46L57 30H22ZM68 34h7M4 40h5" />
        <circle cx="20" cy="46" r="7" />
        <circle cx="58" cy="46" r="7" />
      </>
    ),
  },
  taxi: {
    viewBox: "0 0 80 60",
    body: (
      <>
        <path d="M6 44V32Q6 27 13 26L24 14H54L66 26Q75 27 75 33V44Z" fill="#F6C915" />
        <path d="M27 18H51L60 26H19Z" fill="#FFFBF1" />
        <path d="M6 36H75V44H6Z" fill="#20231F" />
        <path d="M33 7H47V14H33Z" fill="#FFFBF1" />
        <circle cx="22" cy="46" r="7.5" fill="#FFFBF1" />
        <circle cx="60" cy="46" r="7.5" fill="#FFFBF1" />
      </>
    ),
  },
  chai: {
    viewBox: "0 0 64 64",
    body: <path d="M20 16H44L40 52Q32 57 24 52ZM22 28H42M12 58H52M27 11q-4-4 0-8M37 11q-4-4 0-8" />,
  },
  tiffin: {
    viewBox: "0 0 64 64",
    body: (
      <>
        <rect x="14" y="44" width="36" height="14" rx="4" fill="#D95D39" />
        <rect x="14" y="30" width="36" height="14" rx="4" fill="#F7F0DF" />
        <rect x="14" y="16" width="36" height="14" rx="4" fill="#E9AC35" />
        <path d="M11 14V60M53 14V60M19 14Q32-2 45 14" />
      </>
    ),
  },
} as const;

export type DoodleName = keyof typeof DOODLES;

const symbolId = (name: DoodleName) => `doodle-${name}`;

export function DoodleSprite() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <filter id="doodle-wobble">
          <feTurbulence baseFrequency=".04" numOctaves={2} seed={4} />
          <feDisplacementMap in="SourceGraphic" scale={3} />
        </filter>
        {(Object.keys(DOODLES) as DoodleName[]).map((name) => (
          <symbol key={name} id={symbolId(name)} viewBox={DOODLES[name].viewBox}>
            <g filter="url(#doodle-wobble)">{DOODLES[name].body}</g>
          </symbol>
        ))}
      </defs>
    </svg>
  );
}

export function Doodle({ name, className }: { name: DoodleName; className?: string }) {
  return (
    <svg
      viewBox={DOODLES[name].viewBox}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <use href={`#${symbolId(name)}`} />
    </svg>
  );
}
