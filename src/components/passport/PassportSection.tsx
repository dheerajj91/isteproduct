"use client";
import { passport as t } from "@/content/site";
import { usePassport } from "@/lib/browser-data";
import { useToday } from "@/lib/browser-store";
import { badgeStatus, badgeText, isAreaStamped, stampedPlaces, streak, type PassportPlace } from "@/lib/passport";
import { PassportStamp } from "./PassportStamp";
import { useStations } from "./Stations";

/** The grey dashed "?" circle for a station with no stamp yet. */
function EmptyStamp() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="mx-auto block w-full max-w-[84px] text-sand">
      <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 6" />
      <text x="50" y="58" textAnchor="middle" fontSize="24" fill="currentColor" className="font-sans">?</text>
    </svg>
  );
}

/**
 * "Mumbai Local Passport" in the My Local panel (design v16):
 * the streak, one stamp slot per station, and the badges.
 */
export function PassportSection({ places }: { places: PassportPlace[] }) {
  const pass = usePassport();
  const stations = useStations();
  const stamped = stampedPlaces(pass, places);
  const badges = badgeStatus(pass, places, stations.map((s) => s.slug));
  // "Today" only exists in the browser (null while the page is built on the server)
  const today = useToday();
  const days = today === null ? 0 : streak(pass.days, new Date());

  return (
    <section aria-labelledby="passport-title" className="mt-5.5 border-t-[3px] border-gold pt-4">
      <h3 id="passport-title" className="mb-1.5 text-2xl">{t.title}</h3>
      <p className="font-bold text-olive-dark">{t.streak(days)}</p>

      {/* One slot per station: its stamp once any place there is stamped */}
      <ul className="my-3 grid grid-cols-4 gap-2.5">
        {stations.map((s, i) => {
          const on = isAreaStamped(stamped, s.slug);
          return (
            <li key={s.slug} className="text-center text-xs leading-tight">
              {on ? <PassportStamp label={s.shortName} index={i} className="mx-auto w-full max-w-[84px]" /> : <EmptyStamp />}
              <b className="block">{s.shortName}</b>
              <small className="text-grey">{on ? t.stationStamped : t.stationNotYet}</small>
            </li>
          );
        })}
      </ul>

      <h4 className="mt-3.5 mb-1 font-sans text-[15px] font-bold text-indigo">{t.badgesTitle}</h4>
      <ul className="mt-2 mb-3.5 grid gap-2">
        {badges.map((b) => {
          const { name, rule } = badgeText(b.id, stations.length);
          return (
            <li
              key={b.id}
              className={`flex items-center gap-3 rounded-[10px] px-2.5 py-2 ${b.unlocked ? "border-2 border-gold bg-cream" : "border-[1.5px] border-dashed border-sand"}`}
            >
              <svg
                viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
                className={`h-[38px] w-[38px] flex-none rounded-full p-[7px] ${b.unlocked ? "bg-gold text-ink" : "bg-line text-grey"}`}
              >
                <path d={b.icon} />
              </svg>
              <div>
                <b className={b.unlocked ? "text-ink" : "text-grey"}>{name}</b>
                <small className="block text-[13px] text-grey">{b.unlocked ? t.unlocked : t.locked(rule, b.have, b.need)}</small>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
