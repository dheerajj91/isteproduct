"use client";
import { useStore } from "@/lib/browser-store";
import { toastStore } from "@/lib/ui-store";

/** The small message pill at the bottom of the screen (e.g. "Saved to My Local").
    Lives once in the layout; show a message from anywhere with toast("..."). */
export function Toaster() {
  const current = useStore(toastStore);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-[80] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-indigo px-5.5 py-3 text-center text-[15px] font-bold text-cream shadow-[4px_4px_0_var(--color-gold)] transition-all duration-250 ${
        current ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      {current?.message}
    </div>
  );
}
