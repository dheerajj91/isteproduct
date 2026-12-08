import { placesPage as t } from "@/content/site";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { Place } from "@/lib/types";

/** The little rounded tags from the design: price, open late, Wi-Fi, plugs, noise, pets, step-free. */
export function PlaceTags({ place }: { place: Place }) {
  const tags: [IconName, string][] = [
    ["tag", place.priceRange],
    ...(place.openLateNote ? [["moon", t.tags.openLate] as [IconName, string]] : []),
    ...(place.wifi ? [["wifi", t.tags.wifi] as [IconName, string]] : []),
    ...(place.plugs ? [["plug", t.tags.plugs] as [IconName, string]] : []),
    ["volume", t.tags.noise(place.noise)],
    ...(place.petFriendly ? [["paw", t.tags.pet] as [IconName, string]] : []),
    ...(place.stepFree ? [["step", t.tags.step] as [IconName, string]] : []),
  ];
  return (
    <ul className="mt-1 flex flex-wrap gap-1.5">
      {tags.map(([icon, label]) => (
        <li key={label} className="inline-flex items-center gap-[5px] rounded-full border-[1.5px] border-line bg-cream px-[9px] py-[3px] text-[12.5px] font-medium">
          <Icon name={icon} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** "Community reported: … Check on the day" note for places open late. */
export function LateNote({ note }: { note: string }) {
  return <p className="rounded border-l-4 border-gold bg-cream px-2.5 py-1.5 text-[13px]">{t.lateNote(note)}</p>;
}

/** The dashed "SAMPLE LISTING" badge. */
export function SampleBadge() {
  return (
    <span className="self-start rounded border-[1.5px] border-dashed border-grey px-1.5 py-px text-[11px] font-bold tracking-[.06em] text-grey uppercase">
      {t.sample}
    </span>
  );
}
