"use client";
import { useEffect, useRef, useState } from "react";
import { share as t } from "@/content/site";
import { toast } from "@/lib/ui-store";
import { Button } from "./Button";

/** Copy text. Uses the modern clipboard where allowed, else the older way
 *  (needed on non-secure addresses, e.g. the dev site on a phone over Wi-Fi). */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

const icon = { "aria-hidden": true, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", className: "h-4 w-4" } as const;

/**
 * "Copy link" and "Share" for a detail page (PRD R15), in the design's small outline buttons.
 * Share opens the phone's share sheet when the browser has one, otherwise it copies the link.
 * title = what is being shared (the event, place or story), for the labels and the share sheet.
 */
export function ShareButtons({ title, className = "" }: { title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copyLink = async () => {
    if (!(await copyText(location.href))) return toast(t.failed);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const shareLink = async () => {
    const data = { title, url: location.href };
    if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) return copyLink();
    try {
      await navigator.share(data);
    } catch (e) {
      // Closing the share sheet is not an error; anything else: copy the link instead
      if ((e as Error).name !== "AbortError") await copyLink();
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <Button variant="outline" size="sm" onClick={copyLink} aria-label={t.copyLabel(title)} className="min-h-11">
        <svg {...icon}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
        {t.copy}
      </Button>
      <Button variant="outline" size="sm" onClick={shareLink} aria-label={t.shareLabel(title)} className="min-h-11">
        <svg {...icon}><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
        {t.share}
      </Button>
      {/* The small "Copied!" that fades in and out (seen) ... */}
      <span aria-hidden="true" className={`text-sm font-bold text-olive-dark motion-safe:transition-opacity motion-safe:duration-300 ${copied ? "opacity-100" : "opacity-0"}`}>
        {t.copied}
      </span>
      {/* ... and the same news for screen readers (heard) */}
      <span role="status" className="sr-only">{copied ? t.copiedForScreenReaders : ""}</span>
    </div>
  );
}
