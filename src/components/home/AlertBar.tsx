import { home } from "@/content/site";
import { Container } from "@/components/ui/Container";
import type { Alert } from "@/lib/types";

/** The marigold city-alert strip. Shows the first alert for now;
    Pause / Next / Close will start working in a later step. */
export function AlertBar({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) return null;
  const button = "min-h-11 min-w-11 cursor-pointer px-2 text-sm font-bold underline underline-offset-[3px]";
  return (
    <section aria-label="City alerts" className="bg-gold py-1 text-sm text-ink">
      <Container className="flex items-center gap-1">
        <b className="mr-1.5 hidden shrink-0 sm:block">{home.alertLabel}</b>
        <p className="min-w-0 flex-1 py-1.5">{alerts[0].message}</p>
        <button type="button" title="Coming soon" className={`${button} hidden sm:block`}>{home.alertButtons.pause}</button>
        <button type="button" title="Coming soon" className={button}>{home.alertButtons.next}</button>
        <button type="button" title="Coming soon" aria-label={home.alertButtons.close} className={button}>✕</button>
      </Container>
    </section>
  );
}
