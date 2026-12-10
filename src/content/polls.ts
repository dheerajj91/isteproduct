/*
  "Poll of the day" questions (one per day, repeating; from the design).
  Votes are kept in the visitor's own browser only: V1 has no shared vote
  count, so after voting the page shows just "You picked X" (no results).
  Read them through getPolls() in src/lib/data.ts, never directly.
*/
import type { Poll } from "@/lib/types";

export const polls: Poll[] = [
  { id: "poll1", question: "Vada pav or sandwich?", options: ["Vada pav", "Sandwich"] },
  { id: "poll2", question: "Chai or coffee?", options: ["Chai", "Coffee"] },
  { id: "poll3", question: "Local train or cab?", options: ["Local train", "Cab"] },
  { id: "poll4", question: "Marine Drive or Bandstand?", options: ["Marine Drive", "Bandstand"] },
  { id: "poll5", question: "Monsoon or winter?", options: ["Monsoon", "Winter"] },
  { id: "poll6", question: "Window seat or door-side?", options: ["Window seat", "Door-side"] },
  { id: "poll7", question: "Kulfi or ice gola?", options: ["Kulfi", "Ice gola"] },
];
