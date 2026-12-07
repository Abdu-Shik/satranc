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
