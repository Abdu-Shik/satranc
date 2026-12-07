import { MOVE_LABELS } from "./types";
import type { MoveLabel, MoveReview, PositionEval, SideSummary } from "./types";
import { moveAccuracy, winPercent } from "./winrate";

const BOOK_WINDOW_CP = 30;

function thresholdLabel(winDrop: number): MoveLabel {
  if (winDrop >= 30) return "blunder";
  if (winDrop >= 20) return "mistake";
  if (winDrop >= 10) return "inaccuracy";
  return "good";
}

/** Side that plays ply `ply` (1-based) when `firstMover` plays ply 1. */
export function moverOf(ply: number, firstMover: "w" | "b"): "w" | "b" {
  const other = firstMover === "w" ? "b" : "w";
  return ply % 2 === 1 ? firstMover : other;
}

/** evals[i] is the position before playedUci[i]; evals has one more entry than playedUci. */
export function reviewMoves(
  evals: PositionEval[],
  playedUci: string[],
  firstMover: "w" | "b" = "w",
  opts: { book?: boolean } = {},
): MoveReview[] {
  if (evals.length !== playedUci.length + 1) {
    throw new Error(`expected ${playedUci.length + 1} evals, got ${evals.length}`);
  }
  let inBook = opts.book ?? false;
  return playedUci.map((uci, i) => {
    const ply = i + 1;
    const sign = moverOf(ply, firstMover) === "w" ? 1 : -1;
    const before = evals[i];
    const after = evals[i + 1];
    const winBefore = winPercent(sign * before.whiteCp);
    const winAfter = winPercent(sign * after.whiteCp);
    const winDrop = Math.max(0, winBefore - winAfter);

    let label = thresholdLabel(winDrop);
    const isError = label === "mistake" || label === "blunder";
    if (inBook && Math.abs(after.whiteCp) <= BOOK_WINDOW_CP && !isError) {
      label = "book";
    } else {
      inBook = false;
      if (uci === before.bestMoveUci) label = "best";
    }
    return {
      ply,
      label,
      accuracy: moveAccuracy(winBefore, winAfter),
      winDrop,
      bestMoveUci: before.bestMoveUci,
    };
  });
}

function summarizeSide(reviews: MoveReview[]): SideSummary {
  const counts = Object.fromEntries(MOVE_LABELS.map((l) => [l, 0])) as Record<MoveLabel, number>;
  for (const r of reviews) counts[r.label]++;
  const accuracy =
    reviews.length === 0 ? null : reviews.reduce((sum, r) => sum + r.accuracy, 0) / reviews.length;
  return { accuracy, counts };
}

export function summarize(
  reviews: MoveReview[],
  firstMover: "w" | "b" = "w",
): { white: SideSummary; black: SideSummary } {
  return {
    white: summarizeSide(reviews.filter((r) => moverOf(r.ply, firstMover) === "w")),
    black: summarizeSide(reviews.filter((r) => moverOf(r.ply, firstMover) === "b")),
  };
}
