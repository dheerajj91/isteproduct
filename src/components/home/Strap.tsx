/** Decorative hand-drawn strip between sections (Gateway of India + Sea Link). */
export function Strap() {
  return (
    <div aria-hidden="true" className="px-6 py-2 text-center">
      <svg
        viewBox="0 0 520 90"
        className="mx-auto h-auto w-full max-w-[520px] fill-none stroke-ink stroke-[2.5]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g filter="url(#wob)">
          <path d="M4 80H516" />
          {/* Gateway of India */}
          <path d="M64 80V36H136V80M64 36V30Q68 24 72 30V36M128 36V30Q132 24 136 30M92 80V56Q100 44 108 56V80M90 36Q100 16 110 36M100 26V16" />
          {/* Sea Link */}
          <path d="M290 70L300 22L310 70M410 70L420 22L430 70M170 70H500M300 22L240 70M300 22L270 70M300 22L330 70M300 22L360 70M420 22L380 70M420 22L400 70M420 22L440 70M420 22L470 70M300 70V80M420 70V80" />
          <circle cx="200" cy="26" r="9" className="fill-gold" />
        </g>
      </svg>
    </div>
  );
}
