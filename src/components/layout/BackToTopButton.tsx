"use client";
// Runs in the browser: it scrolls the page and animates the little train.

import { useRef } from "react";
import { footer } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { prefersReducedMotion } from "@/lib/browser-store";

/*
  The footer's "Back to top" button (design v16, #totop).
  Click: the page scrolls smoothly to the top while the tiny train
  drives 70px to the right and fades out (0.42 s).
  Keyboard focus moves to the top of the page too.
  "Reduce motion" on: no train ride, the page jumps straight to the top.
*/
export function BackToTopButton() {
  const train = useRef<SVGSVGElement>(null);

  const goToTop = () => {
    const reduce = prefersReducedMotion();
    if (!reduce) {
      train.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(70px)", opacity: 0 }],
        { duration: 420 },
      );
    }
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    document.getElementById("top")?.focus({ preventScroll: true });
  };

  return (
    <Button variant="light" onClick={goToTop}>
      {/* Tiny local train, drawn like the design */}
      <svg ref={train} width="34" height="16" viewBox="0 0 34 16" aria-hidden="true">
        <rect x="1" y="2" width="32" height="10" rx="3" className="fill-verm" />
        <rect x="1" y="7" width="32" height="2" className="fill-taxi" />
        <path d="M6 5h4M14 5h4M22 5h4" className="stroke-paper" strokeWidth={3} />
        <circle cx="8" cy="14" r="2" className="fill-cream" />
        <circle cx="26" cy="14" r="2" className="fill-cream" />
      </svg>
      {footer.backToTop}
    </Button>
  );
}
