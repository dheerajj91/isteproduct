"use client";
import { search as t } from "@/content/site";
import { Button } from "./Button";
import { Doodle } from "./Doodle";
import { Icon } from "./Icon";

/** Friendly "nothing found" box for a search, with a button to clear it. */
export function NoSearchResults({ query, onClear, dark = false }: { query: string; onClear: () => void; dark?: boolean }) {
  return (
    <div
      role="status"
      className={`rounded-xl border-2 border-dashed px-4 py-10 text-center font-display text-[22px] font-bold ${
        dark ? "border-cream/50 text-cream" : "border-line bg-paper text-indigo"
      }`}
    >
      <Doodle name="taxi" className="mx-auto mb-1.5 h-[54px] w-[72px]" />
      <p>{t.noMatch(query.trim())}</p>
      <Button variant={dark ? "light" : "outline"} onClick={onClear} className="mt-3.5 font-sans">
        {t.clearButton}
      </Button>
    </div>
  );
}

/*
  The search box (PRD R9). Not in the design, so it borrows the look of
  each page's own controls:
  - "chip": the rounded chips on Places and News
  - "dark": the dark dropdowns on the indigo Events section
*/
const looks = {
  chip: "rounded-full border-[1.5px] border-sand bg-paper text-ink placeholder:text-grey",
  dark: "rounded-lg border-[1.5px] border-cream/60 bg-night text-cream placeholder:text-cream/70",
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  look?: keyof typeof looks;
  className?: string;
};

export function SearchBox({ value, onChange, placeholder, look = "chip", className = "" }: Props) {
  return (
    <div role="search" className={`relative w-full max-w-md ${className}`}>
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 opacity-70" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        aria-label={t.label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        className={`min-h-11 w-full py-2 pr-11 pl-10 text-sm ${looks[look]}`}
      />
      {value && (
        <button
          type="button"
          aria-label={t.clear}
          onClick={() => onChange("")}
          className="absolute top-1/2 right-1 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-base font-bold"
        >
          ✕
        </button>
      )}
    </div>
  );
}
