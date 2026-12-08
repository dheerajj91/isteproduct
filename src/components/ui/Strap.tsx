/** Decorative hand-drawn strip between sections. Each page has its own drawing (from the design). */

// News: 9 street lamps along a curved sea wall (Marine Drive's "Queen's Necklace")
const lamps = Array.from({ length: 9 }, (_, k) => {
  const s = (k + 1) / 10, x = 10 + 500 * s, y = 72 - 164 * s + 164 * s * s;
  return (
    <g key={k}>
      <path d={`M${x} ${y}V${y - 9}`} />
      <circle cx={x} cy={y - 11} r="3" className="fill-gold" />
    </g>
  );
});

const art = {
  // Gateway of India + Sea Link
  home: (
    <>
      <path d="M64 80V36H136V80M64 36V30Q68 24 72 30V36M128 36V30Q132 24 136 30M92 80V56Q100 44 108 56V80M90 36Q100 16 110 36M100 26V16" />
      <path d="M290 70L300 22L310 70M410 70L420 22L430 70M170 70H500M300 22L240 70M300 22L270 70M300 22L330 70M300 22L360 70M420 22L380 70M420 22L400 70M420 22L440 70M420 22L470 70M300 70V80M420 70V80" />
      <circle cx="200" cy="26" r="9" className="fill-gold" />
    </>
  ),
  // Station canopy + a theatre front
  events: (
    <>
      <path d="M12 54H208L196 42H24ZM50 54V80M100 54V80M150 54V80M60 42V28H160V42M60 28L72 20H148L160 28M108 20V10" />
      <path d="M280 80V44H420V80M282 44V32L290 22L298 32V44M402 44V32L410 22L418 32V44M330 44Q350 2 370 44M350 23V8M300 80V62Q306 54 312 62V80M388 80V62Q394 54 400 62V80M340 80V64Q350 52 360 64V80" />
      <circle cx="470" cy="24" r="9" className="fill-gold" />
    </>
  ),
  // A domed pavilion + a lighthouse and a row of awnings
  places: (
    <>
      <path d="M40 80H150M72 80V54M95 80V54M118 80V54M56 54H134M56 54Q95 4 134 54M95 29V16" />
      <path d="M244 80L248 14H262L266 80M246 34H264M245 56H265M280 80V58L300 46V58L320 46V58L340 46V58L360 46V58L380 46V80M404 80L407 22H419L422 80M406 44H420M255 8Q262 2 255 -4" />
      <circle cx="470" cy="24" r="9" className="fill-gold" />
    </>
  ),
  news: (
    <>
      <path d="M10 72Q260 -10 510 72M10 82Q260 0 510 82" />
      {lamps}
      <circle cx="470" cy="22" r="9" className="fill-gold" />
    </>
  ),
};

export function Strap({ variant = "home" }: { variant?: keyof typeof art }) {
  return (
    <div aria-hidden="true" className="px-6 py-2 text-center">
      <svg
        viewBox="0 0 520 90"
        className="mx-auto h-auto w-full max-w-[520px] fill-none stroke-ink stroke-[2.5]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g filter="url(#wob)">
          {variant !== "news" && <path d="M4 80H516" /> /* ground line (the News sea wall has none) */}
          {art[variant]}
        </g>
      </svg>
    </div>
  );
}
