import type { ReactNode } from "react";

/*
  The design's paper cards.
  - "sticker": thick ink border, hard shadow, a strip of tape on top and a
    slight tilt (odd cards tilt left, even cards tilt right). Lifts on hover.
  - "poster": indigo border with a marigold shadow, no tilt.
*/
const variants = {
  sticker:
    "border-[2.5px] border-ink shadow-sticker-lg odd:-rotate-1 even:rotate-1 transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-0 " +
    // the tape strip
    "before:absolute before:-top-[11px] before:left-1/2 before:h-[18px] before:w-14 before:-translate-x-1/2 before:-rotate-[1.5deg] before:border before:border-dashed before:border-ink/30 before:bg-tape before:content-['']",
  poster: "border-2 border-indigo shadow-gold",
};

type CardProps = {
  children: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
  as?: "article" | "div" | "section";
};

export function Card({ children, variant = "sticker", className = "", as: Tag = "article" }: CardProps) {
  return (
    <Tag className={`relative rounded-2xl bg-paper p-5 sm:p-6 ${variants[variant]} ${className}`}>
      {children}
    </Tag>
  );
}
