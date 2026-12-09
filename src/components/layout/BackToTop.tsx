"use client";

import { useRef } from "react";
import { buttonClasses } from "@/components/ui/Button";

/** Footer "Back to top" button: the little train pulls away as the page scrolls up. */
export function BackToTop() {
  const trainRef = useRef<SVGSVGElement>(null);

  function handleClick() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) {
      trainRef.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(70px)", opacity: 0 }],
        { duration: 420 },
      );
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <button type="button" onClick={handleClick} className={buttonClasses("outline-light")}>
      <svg ref={trainRef} width="34" height="16" viewBox="0 0 34 16" aria-hidden="true">
        <rect x="1" y="2" width="32" height="10" rx="3" fill="#D95D39" />
        <rect x="1" y="7" width="32" height="2" fill="#F6C915" />
        <path d="M6 5h4M14 5h4M22 5h4" stroke="#FFFBF1" strokeWidth="3" />
        <circle cx="8" cy="14" r="2" fill="#F7F0DF" />
        <circle cx="26" cy="14" r="2" fill="#F7F0DF" />
      </svg>
      Back to top
    </button>
  );
}
