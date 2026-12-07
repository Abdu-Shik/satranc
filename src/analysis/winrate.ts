import type { Score } from "./types";

export const MATE_CP = 10000;

export function scoreToWhiteCp(score: Score, turn: "w" | "b"): number {
  let cp: number;
  if ("cp" in score) {
    cp = score.cp;
  } else {
    // mate 0: the side to move is already mated
    cp = score.mate > 0 ? MATE_CP : -MATE_CP;
  }
  return turn === "w" ? cp : -cp;
}

export function winPercent(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export function moveAccuracy(winBefore: number, winAfter: number): number {
  const raw = 103.1668 * Math.exp(-0.04354 * (winBefore - winAfter)) - 3.1669;
  return Math.min(100, Math.max(0, raw));
}

export function formatEval(whiteCp: number): string {
  if (whiteCp >= MATE_CP) return "+M";
  if (whiteCp <= -MATE_CP) return "-M";
  const pawns = (whiteCp / 100).toFixed(1);
  if (pawns === "0.0" || pawns === "-0.0") return "0.0";
  return whiteCp > 0 ? `+${pawns}` : pawns;
}
