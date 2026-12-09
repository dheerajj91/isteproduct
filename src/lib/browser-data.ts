"use client";
/*
  DATA-ACCESS LAYER, browser half.
  ---------------------------------
  Things a visitor DOES (save a place, vote in a poll) are kept in this
  browser for now. When the database exists, only the insides of these
  functions change (e.g. submitPollVote() sends the vote to the server);
  the components that call them stay the same.

  Reading content (events, places, news...) stays in src/lib/data.ts.
*/
import { createLocalStore, dayNumber, useStore } from "@/lib/browser-store";
import type { Poll, Submission } from "@/lib/types";

/* ================= Submit a listing (PRD 5.4) ================= */

type StoredSubmission = Submission & { id: string; sentAt: string; status: "pending-review" };
const submissionsStore = createLocalStore<StoredSubmission[]>("submissions", [], (raw) =>
  Array.isArray(raw) ? (raw as StoredSubmission[]) : [],
);

/**
 * Send a "Submit a listing" form to the editors.
 * FOR NOW: keeps it in this browser (the last 20) and says it worked.
 * LATER (backend teammate): replace the inside with a real request, e.g.
 *   const res = await fetch("/api/submissions", { method: "POST", body: formData });
 * The server must check everything again, rate-limit, store the images,
 * and put the submission in the editors' review queue. Nothing is ever
 * published automatically.
 */
export async function submitListing(data: Submission): Promise<{ ok: true; id: string } | { ok: false }> {
  try {
    const id = `sub-${Date.now()}`;
    const saved: StoredSubmission = { ...data, id, sentAt: new Date().toISOString(), status: "pending-review" };
    submissionsStore.set([...submissionsStore.get(), saved].slice(-20));
    return { ok: true, id };
  } catch {
    return { ok: false };
  }
}

/* ================= My Local: saved places ================= */

const EMPTY: string[] = [];
const savedStore = createLocalStore<string[]>("saved", EMPTY, (raw) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : EMPTY,
);

/** The ids of saved places, oldest first. Updates live in every component. */
export function useSavedPlaceIds() {
  return useStore(savedStore);
}

/** Save or un-save a place. Returns true if it is now saved. */
export function toggleSavedPlace(id: string) {
  const ids = savedStore.get();
  const isSaved = ids.includes(id);
  savedStore.set(isSaved ? ids.filter((x) => x !== id) : [...ids, id]);
  return !isSaved;
}

export function clearSavedPlaces() {
  savedStore.set([]);
}

/* ================= Events: "Going" ================= */

const goingStore = createLocalStore<string[]>("going", EMPTY, (raw) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : EMPTY,
);

/** Ids of events this browser marked as "Going". */
export function useGoingIds() {
  return useStore(goingStore);
}

/** Mark or unmark "Going". Returns true if now going. Later: send to the server. */
export function toggleGoing(eventId: string) {
  const ids = goingStore.get();
  const going = ids.includes(eventId);
  goingStore.set(going ? ids.filter((x) => x !== eventId) : [...ids, eventId]);
  return !going;
}

/* ================= News: local updates already read ================= */

const readStore = createLocalStore<string[]>("read", EMPTY, (raw) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : EMPTY,
);

/** Ids of local updates this browser has marked as read. */
export function useReadUpdateIds() {
  return useStore(readStore);
}

/** "Mark all read": remembers these update ids. */
export function markUpdatesRead(ids: string[]) {
  readStore.set([...new Set([...readStore.get(), ...ids])]);
}

/* ================= City alert bar: closed ================= */

const alertsClosedStore = createLocalStore<boolean>("alx", false, (raw) => raw === true);

/** True once this browser has closed the city alert bar (it stays closed, like the design). */
export function useAlertsClosed() {
  return useStore(alertsClosedStore);
}

export function closeAlerts() {
  alertsClosedStore.set(true);
}

/* ================= Poll of the day ================= */

type StoredVote = { day: number; pollId: string; choice: 0 | 1 } | null;
const voteStore = createLocalStore<StoredVote>("poll", null, (raw) => {
  const v = raw as StoredVote;
  return v && typeof v.day === "number" && typeof v.pollId === "string" && (v.choice === 0 || v.choice === 1) ? v : null;
});

/** Today's question: the polls take turns, one per day (like the design). */
export function pollForDay(polls: Poll[], day: number) {
  return polls[day % polls.length];
}

/** The answer this browser gave to today's poll, or null if it hasn't voted. */
export function useMyVote(poll: Poll | null, day: number | null): 0 | 1 | null {
  const vote = useStore(voteStore);
  return vote && poll && vote.day === day && vote.pollId === poll.id ? vote.choice : null;
}

/**
 * Record a vote (one per browser per day) and return the vote counts.
 * For now: the sample counts plus your own vote. Later: POST to the server
 * and return the real counts.
 */
export async function submitPollVote(poll: Poll, choice: 0 | 1): Promise<[number, number]> {
  const day = dayNumber();
  const existing = voteStore.get();
  if (!(existing && existing.day === day && existing.pollId === poll.id)) {
    voteStore.set({ day, pollId: poll.id, choice });
  }
  return getPollCounts(poll, choice);
}

/** Vote counts to show in the results (sample numbers + your vote). */
export function getPollCounts(poll: Poll, myChoice: 0 | 1): [number, number] {
  const counts: [number, number] = [...poll.baseCounts];
  counts[myChoice] += 1;
  return counts;
}
