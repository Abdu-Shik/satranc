import { reviewMoves, summarize } from "../analysis/classify";
import type { MoveReview, PositionEval } from "../analysis/types";

export const FAST_DEPTH = 12;
export const DEEP_DEPTH = 18;

export type ReviewPass = "fast" | "deep" | "done";

export interface ReviewState {
  pass: ReviewPass;
  evals: (PositionEval | undefined)[];
  moves: (MoveReview | undefined)[];
  summary: ReturnType<typeof summarize>;
}

export interface Evaluator {
  evaluate(fen: string, depth: number): Promise<PositionEval>;
}

/** Reviews every move whose before and after positions are evaluated, from move 1 onward. */
export function buildState(
  evals: (PositionEval | undefined)[],
  playedUci: string[],
  pass: ReviewPass,
  firstMover: "w" | "b" = "w",
): ReviewState {
  // Book detection walks from move 1, so only the contiguous evaluated prefix is reviewed.
  let known = 0;
  while (known < evals.length && evals[known]) known++;
  const reviewed =
    known >= 2
      ? reviewMoves(
          evals.slice(0, known) as PositionEval[],
          playedUci.slice(0, known - 1),
          firstMover,
        )
      : [];
  const moves: (MoveReview | undefined)[] = playedUci.map((_, i) => reviewed[i]);
  return { pass, evals: [...evals], moves, summary: summarize(reviewed, firstMover) };
}

export function sideToMove(fen: string | undefined): "w" | "b" {
  return fen?.split(" ")[1] === "b" ? "b" : "w";
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("review aborted", "AbortError");
}

/** Fast pass at depth 12, then a deep pass at depth 18; calls onUpdate after every position. */
export async function runReview(
  fens: string[],
  playedUci: string[],
  engine: Evaluator,
  onUpdate: (state: ReviewState) => void,
  signal: AbortSignal,
): Promise<ReviewState> {
  const evals: (PositionEval | undefined)[] = fens.map(() => undefined);
  const firstMover = sideToMove(fens[0]);
  for (const [pass, depth] of [
    ["fast", FAST_DEPTH],
    ["deep", DEEP_DEPTH],
  ] as const) {
    for (let i = 0; i < fens.length; i++) {
      throwIfAborted(signal);
      evals[i] = await engine.evaluate(fens[i], depth);
      throwIfAborted(signal);
      onUpdate(buildState(evals, playedUci, pass, firstMover));
    }
  }
  const final = buildState(evals, playedUci, "done", firstMover);
  onUpdate(final);
  return final;
}
