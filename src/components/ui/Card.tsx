import type { ReactNode } from "react";

/*
  The design's cards.
  - "sticker": paper card, thick ink border, hard shadow, a strip of tape on
    top and a slight tilt (odd cards tilt left, even cards right). Lifts and wiggles on hover.
  - "poster": paper card, indigo border with a marigold shadow, no tilt.
  - "event": cream card on the indigo Events section, tilted, lifts on hover.
  - "place": paper card with a thin border (Places page), tilted, lifts on hover.
*/
const tilt =
  "odd:-rotate-1 even:rotate-1 transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-0 hover:animate-wiggle";

const variants = {
  sticker:
    `rounded-2xl bg-paper p-5 sm:p-6 border-[2.5px] border-ink shadow-sticker-lg ${tilt} ` +
    // the tape strip
    "before:absolute before:-top-[11px] before:left-1/2 before:h-[18px] before:w-14 before:-translate-x-1/2 before:-rotate-[1.5deg] before:border before:border-dashed before:border-ink/30 before:bg-tape before:content-['']",
  poster: "rounded-2xl bg-paper p-5 sm:p-6 border-2 border-indigo shadow-gold",
  place: `rounded-xl bg-paper p-5 border border-line ${tilt}`,
  // (focus outline back to vermilion: the Events section around it uses cream)
  event: `rounded-xl bg-cream p-6 sm:p-7 text-ink [&_:focus-visible]:outline-verm-dark! ${tilt}`,
};

type CardProps = {
  children: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
  as?: "article" | "div" | "section" | "li";
};

export function Card({ children, variant = "sticker", className = "", as: Tag = "article" }: CardProps) {
  return <Tag className={`relative ${variants[variant]} ${className}`}>{children}</Tag>;
}
