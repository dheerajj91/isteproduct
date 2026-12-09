/** Small line icons from the design (used on place tags). Drawn in the current text colour. */
const paths = {
  tag: <path d="M3 12.5V4h8.5L21 13.5 13.5 21zM7.5 8h.01" />,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  wifi: <path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01" />,
  plug: <path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5" />,
  volume: <path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />,
  paw: (
    <>
      <circle cx="6" cy="11" r="2" />
      <circle cx="10" cy="6.5" r="2" />
      <circle cx="14" cy="6.5" r="2" />
      <circle cx="18" cy="11" r="2" />
      <path d="M12 12c-3.5 0-6 3-5 5.5 1 2 3 1.5 5 1.5s4 .5 5-1.5c1-2.5-1.5-5.5-5-5.5z" />
    </>
  ),
  step: <path d="M11 7v7h5l3 6M11 10h5M8 13a5.5 5.5 0 1 0 8 6.5" />,
  search: <path d="M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14ZM20 20l-4-4" />,
};
// (the "step-free" icon also has a head:)
const stepHead = <circle cx="11" cy="4" r="2" />;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 fill-none stroke-current stroke-2 ${className}`} strokeLinecap="round" strokeLinejoin="round">
      {name === "step" && stepHead}
      {paths[name]}
    </svg>
  );
}
