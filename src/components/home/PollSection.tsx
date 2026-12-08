import { home } from "@/content/site";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";

/** "Poll of the day". Looks right now; voting comes in a later step. */
export function PollSection() {
  const poll = home.poll;
  const big =
    "min-h-24 cursor-pointer rounded-xl font-display text-[clamp(20px,3.4vw,28px)] font-bold text-white shadow-[4px_4px_0_var(--color-ink)] transition-transform hover:-translate-y-[3px]";
  return (
    <section id="poll" aria-labelledby="poll-heading" className="scroll-mt-6">
      <Container className="pb-[72px]">
        <Card variant="poster" as="div" className="p-7!">
          <span className="text-xs font-bold text-olive-dark">{poll.kicker}</span>
          <h2 id="poll-heading" className="mt-1.5 mb-5 flex items-center gap-3 text-[clamp(26px,4vw,36px)]">
            Poll of the day: {poll.question}
            <Doodle name="vadapav" className="h-11 w-11 text-ink" />
          </h2>
          <div className="grid gap-4 min-[481px]:grid-cols-2">
            <button type="button" title="Coming soon" className={`${big} bg-verm-dark`}>{poll.optionA}</button>
            <button type="button" title="Coming soon" className={`${big} bg-indigo`}>{poll.optionB}</button>
          </div>
        </Card>
      </Container>
    </section>
  );
}
