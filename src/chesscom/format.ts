import type { GameSummary } from "./types";

const DRAW_RESULTS = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "50move",
  "timevsinsufficient",
]);

export type Outcome = "win" | "loss" | "draw";

export function outcomeFor(game: GameSummary, username: string): Outcome {
  const side =
    game.white.username.toLowerCase() === username.toLowerCase() ? game.white : game.black;
  if (side.result === "win") return "win";
  return DRAW_RESULTS.has(side.result) ? "draw" : "loss";
}

export function opponentOf(game: GameSummary, username: string) {
  return game.white.username.toLowerCase() === username.toLowerCase() ? game.black : game.white;
}

/** "600" → "10 min", "180+2" → "3+2", "1/86400" → "daily" */
export function formatTimeControl(tc: string): string {
  if (tc.includes("/")) return "daily";
  const [base, inc] = tc.split("+").map(Number);
  const minutes = base / 60;
  const baseText = Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1);
  return inc ? `${baseText}+${inc}` : `${baseText} min`;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-11" → "November 2026" */
export function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${year}`;
}

export const TIME_CLASSES = ["bullet", "blitz", "rapid", "daily"] as const;
export type TimeFilter = "all" | (typeof TIME_CLASSES)[number];

export function filterByTimeClass(games: GameSummary[], filter: TimeFilter): GameSummary[] {
  return filter === "all" ? games : games.filter((g) => g.timeClass === filter);
}

export function timeClassLabel(timeClass: string): string {
  return timeClass.charAt(0).toUpperCase() + timeClass.slice(1);
}
