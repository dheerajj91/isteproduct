"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { myLocal } from "@/content/site";
import { PassportSection } from "@/components/passport/PassportSection";
import { Button } from "@/components/ui/Button";
import { clearSavedPlaces, toggleSavedPlace, useSavedPlaceIds } from "@/lib/browser-data";
import { useStore } from "@/lib/browser-store";
import { closeMyLocal, myLocalPanel, requestMapRoute, toast } from "@/lib/ui-store";

/** What the panel needs to know about each place (looked up in the layout). */
export type SavablePlace = {
  id: string;
  title: string;
  /** Its neighbourhood: which map stop the "Show on map" train drives to. */
  areaSlug: string;
  areaName: string;
  /** Map height of its neighbourhood: bigger = further south. Used to order the plan. */
  mapY: number;
  /** For the passport badges ("Stamp 3 cafes", "Stamp 2 open-late places"). */
  categorySlug: string;
  openLate: boolean;
};

/** Saved places for the plan: the 4 latest, ordered south to north (like the design). */
export function planRoute(savedIds: string[], places: SavablePlace[]) {
  return savedIds
    .map((id) => places.find((p) => p.id === id))
    .filter((p): p is SavablePlace => Boolean(p))
    .slice(-4)
    .sort((a, b) => b.mapY - a.mapY);
}

const smallButton =
  "min-h-11 cursor-pointer rounded-lg border-[1.5px] border-verm-dark px-3 text-[13px] font-bold text-verm-dark";

/** The "My Local" side panel: saved places + Plan my Saturday. */
export function MyLocalPanel({ places }: { places: SavablePlace[] }) {
  const open = useStore(myLocalPanel);
  const savedIds = useSavedPlaceIds();
  const [confirming, setConfirming] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const removedAt = useRef<number | null>(null); // which row was just removed (to move focus)

  const saved = savedIds.map((id) => places.find((p) => p.id === id)).filter((p): p is SavablePlace => Boolean(p));
  const route = planRoute(savedIds, places);
  const planReady = route.length >= 3;

  // After "Remove", the button you pressed is gone. Move focus to the next
  // Remove button (or the one above it), or to ✕ when the list is empty.
  useEffect(() => {
    if (removedAt.current === null) return;
    const buttons = listRef.current?.querySelectorAll("button") ?? [];
    (buttons[Math.min(removedAt.current, buttons.length - 1)] ?? closeRef.current)?.focus();
    removedAt.current = null;
  }, [saved.length]);

  const close = () => {
    setConfirming(false);
    closeMyLocal();
  };

  // "Show on map": close the panel and hand the route to the homepage map.
  // On another page the button is a link to Home, so the taxi takes you there first.
  const onHome = usePathname() === "/";
  const showOnMap = () => {
    requestMapRoute({
      stops: route.map((p, i) => ({ areaSlug: p.areaSlug, title: p.title, slot: myLocal.plan.slots[i] })),
      fromOtherPage: !onHome,
    });
    close();
  };

  // While open: lock page scrolling, focus the close button, keep Tab inside
  // the panel, Escape closes. On close, focus goes back where it was.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => closeRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setConfirming(false);
        closeMyLocal();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const f = [...panelRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (!panelRef.current.contains(cur) || (e.shiftKey && cur === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && cur === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener?.focus?.();
    };
  }, [open]);

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "visible" : "invisible delay-300"}`} inert={!open}>
      {/* Dark backdrop: click to close */}
      <div onClick={close} className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mylocal-title"
        className={`absolute inset-y-0 right-0 w-full max-w-[440px] overflow-y-auto border-l-[3px] border-indigo bg-paper px-5.5 pt-5 pb-[calc(28px+env(safe-area-inset-bottom))] transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="mylocal-title" className="text-[30px]">{myLocal.title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={myLocal.close}
            className="h-11 w-11 cursor-pointer rounded-full border-2 border-indigo text-lg font-bold text-indigo"
          >
            ✕
          </button>
        </div>

        {/* Saved places */}
        <ul ref={listRef}>
          {saved.map((p, i) => (
            <li key={p.id} className="flex items-center justify-between gap-3 border-t border-line py-3">
              <div>
                <b>{p.title}</b>
                <small className="block text-grey">{p.areaName} · {myLocal.sample}</small>
              </div>
              <button
                type="button"
                className={smallButton}
                aria-label={`Remove ${p.title} from My Local`}
                onClick={() => {
                  removedAt.current = i;
                  toggleSavedPlace(p.id);
                  toast(myLocal.removed);
                }}
              >
                {myLocal.remove}
              </button>
            </li>
          ))}
        </ul>
        {saved.length === 0 && <p>{myLocal.empty}</p>}

        {/* Plan my Saturday */}
        <section aria-labelledby="plan-title" className="mt-5.5 border-t-[3px] border-gold pt-4">
          <h3 id="plan-title" className="mb-1.5 text-2xl">{myLocal.plan.title}</h3>
          <p>
            {planReady
              ? saved.length > 4 ? myLocal.plan.latestFour : myLocal.plan.ordered
              : myLocal.plan.needMore(route.length)}
          </p>
          {planReady && (
            <ol className="my-3.5 border-l-[3px] border-dashed border-olive pl-5.5">
              {route.map((p, i) => (
                <li key={p.id} className="relative pb-3.5 pl-3.5 before:absolute before:top-[3px] before:-left-[30px] before:h-3.5 before:w-3.5 before:rounded-full before:border-[3px] before:border-paper before:bg-verm before:shadow-[0_0_0_2px_var(--color-olive)] before:content-['']">
                  <small className="block text-xs font-bold tracking-[.08em] text-olive-dark uppercase">{myLocal.plan.slots[i]}</small>
                  <b>{p.title}</b>
                  <span className="block text-sm text-grey">{p.areaName}</span>
                </li>
              ))}
            </ol>
          )}
          {/* The train drives the plan on the homepage map (needs at least 1 saved place) */}
          {route.length > 0 && !onHome ? (
            // The link's click (mouse or Enter) bubbles up to this wrapper, which hands over the route
            <span onClick={showOnMap} className="contents">
              <Button href="/" className="mt-1">{myLocal.plan.showOnMap}</Button>
            </span>
          ) : (
            <Button onClick={showOnMap} disabled={route.length === 0} className="mt-1 disabled:cursor-not-allowed disabled:opacity-50">
              {myLocal.plan.showOnMap}
            </Button>
          )}
        </section>

        {/* Mumbai Local Passport: streak, station stamps, badges */}
        <PassportSection places={places} />

        {/* Clear all, with a "are you sure?" step */}
        <div className="mt-5.5 flex flex-wrap items-center gap-2.5">
          {confirming ? (
            <span className="flex flex-wrap items-center gap-2">
              {myLocal.clearConfirm}
              <button
                type="button"
                className={smallButton}
                onClick={() => {
                  clearSavedPlaces();
                  setConfirming(false);
                  toast(myLocal.cleared);
                  closeRef.current?.focus();
                }}
              >
                {myLocal.clearYes}
              </button>
              <button type="button" className={smallButton} onClick={() => setConfirming(false)}>
                {myLocal.clearNo}
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => (savedIds.length ? setConfirming(true) : toast(myLocal.nothingToClear))}
              className="inline-flex cursor-pointer items-center rounded-lg border-2 border-indigo px-7 py-3.5 text-[15px] font-bold text-indigo"
            >
              {myLocal.clearAll}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
