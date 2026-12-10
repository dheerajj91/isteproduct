"use client";
// Runs in the browser: it knows today's date and remembers your vote.

import { useEffect, useRef, useState } from "react";
import { home } from "@/content/site";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { pollForDay, submitPollVote, useMyVote } from "@/lib/browser-data";
import { useToday } from "@/lib/browser-store";
import type { Poll } from "@/lib/types";

/** Today's question. Hidden (but taking space) until the browser knows the date. */
function useTodaysPoll(polls: Poll[]) {
  const today = useToday();
  return { today, poll: today === null ? polls[0] : pollForDay(polls, today), ready: today !== null };
}

/** Just the question text, for the small "Poll" card higher up the page. */
export function TodayPollQuestion({ polls }: { polls: Poll[] }) {
  const { poll, ready } = useTodaysPoll(polls);
  return <span className={ready ? "" : "invisible"}>{poll.question}</span>;
}

/** After voting: just your answer (V1 has no shared results to show). */
function YourPick({ poll, choice, focusOnShow = false }: { poll: Poll; choice: 0 | 1; focusOnShow?: boolean }) {
  // Just voted: the vote buttons are gone, so move focus here (screen readers read it).
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusOnShow) boxRef.current?.focus();
  }, [focusOnShow]);

  return (
    <div ref={boxRef} tabIndex={-1} aria-live="polite" className="outline-none">
      <p className="text-[clamp(20px,3vw,26px)]">
        <b>
          {home.poll.youPicked} {poll.options[choice]}.
        </b>
      </p>
      <p className="mt-2 mb-3.5 text-[13px] text-grey">{home.poll.note}</p>
    </div>
  );
}

/** "Poll of the day": vote once a day; your vote is kept in this browser. */
export function PollSection({ polls }: { polls: Poll[] }) {
  const { today, poll, ready } = useTodaysPoll(polls);
  const myVote = useMyVote(poll, today);
  const [justVoted, setJustVoted] = useState(false);
  const big =
    "min-h-24 cursor-pointer rounded-xl font-display text-[clamp(20px,3.4vw,28px)] font-bold text-white shadow-[4px_4px_0_var(--color-ink)] transition-transform hover:-translate-y-[3px] disabled:cursor-default";

  return (
    <section id="poll" aria-labelledby="poll-heading" className="scroll-mt-6">
      <Container className="pb-[72px]">
        <Card variant="poster" as="div" className="p-7!">
          <span className="text-xs font-bold text-olive-dark">{home.poll.kicker}</span>
          <h2 id="poll-heading" className={`mt-1.5 mb-5 flex items-center gap-3 text-[clamp(26px,4vw,36px)] ${ready ? "" : "invisible"}`}>
            {home.poll.prefix}{poll.question}
            <Doodle name="vadapav" className="h-11 w-11 text-ink" />
          </h2>

          {myVote === null ? (
            <div className="grid gap-4 min-[481px]:grid-cols-2">
              {([0, 1] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    setJustVoted(true);
                    submitPollVote(poll, k);
                  }}
                  className={`${big} ${k === 0 ? "bg-verm-dark" : "bg-indigo"}`}
                >
                  {poll.options[k]}
                </button>
              ))}
            </div>
          ) : (
            <YourPick poll={poll} choice={myVote} focusOnShow={justVoted} />
          )}
        </Card>
      </Container>
    </section>
  );
}
