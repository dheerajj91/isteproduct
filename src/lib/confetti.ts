import { prefersReducedMotion } from "@/lib/browser-store";

// The design's 4 confetti colours, read from the theme (src/app/globals.css)
const COLOURS = ["var(--color-verm)", "var(--color-gold)", "var(--color-indigo)", "var(--color-olive)"];

/**
 * A burst of confetti from the middle of the screen (design v16, when a badge
 * unlocks): 46 little pieces fly up, spin and fall for 1.7 s, then are removed.
 * Skipped when "reduce motion" is on. Hidden from screen readers.
 */
export function confetti() {
  if (prefersReducedMotion()) return;
  const wrap = document.createElement("div");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "pointer-events-none fixed inset-0 z-90 overflow-hidden";
  for (let i = 0; i < 46; i++) {
    const piece = document.createElement("i");
    piece.className = "absolute top-[60%] h-3.5 w-[9px] animate-confetti";
    piece.style.cssText = [
      `left:${50 + (Math.random() - 0.5) * 20}%`,
      `background:${COLOURS[i % 4]}`,
      `--x:${(Math.random() - 0.5) * 600}px`, // how far sideways it lands
      `--y:${-120 - Math.random() * 320}px`, // how high it flies
      `--r:${Math.random() * 720}deg`, // how much it spins
      `animation-delay:${Math.random() * 0.15}s`,
    ].join(";");
    wrap.appendChild(piece);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2000);
}
