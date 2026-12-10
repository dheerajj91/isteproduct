import type { Metadata } from "next";
import Link from "next/link";
import { CalendarBrowser } from "@/components/calendar/CalendarBrowser";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { NextStation } from "@/components/ui/NextStation";
import { calendarPage as t } from "@/content/site";
import { getCategories, getEvents, getHolidays, getNeighbourhoods } from "@/lib/data";

export const metadata: Metadata = { title: "Calendar · Mumbai Local – मुंबई" };

/*
  CALENDAR PAGE (design v29, "calendar" view): "The city's timetable".
  A month calendar of events, public holidays and city days.
  Everything is read through the data layer (getEvents, getHolidays).
*/
export default async function CalendarPage() {
  const [events, holidays, types, neighbourhoods] = await Promise.all([
    getEvents(),
    getHolidays(),
    getCategories("event", { childrenOf: "events" }), // the filter chips
    getNeighbourhoods(), // area names in the day panel
  ]);

  return (
    <>
      <Container className="pt-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      <section aria-labelledby="calendar-title" className="pt-4 pb-16">
        <Container>
          <h1 id="calendar-title" className="flex items-center gap-3 text-[32px] text-indigo desk:text-[40px]">
            {t.title}
            <Doodle name="calendar" className="h-12 w-12 text-indigo" />
          </h1>

          <div className="mt-6">
            <CalendarBrowser
              events={events}
              holidays={holidays}
              types={types.map((c) => ({ slug: c.slug, name: c.name }))}
              areaNames={Object.fromEntries(neighbourhoods.map((n) => [n.slug, n.name]))}
            />
          </div>
        </Container>
      </section>

      <NextStation label={t.nextStation.label} href={t.nextStation.href} />
    </>
  );
}
