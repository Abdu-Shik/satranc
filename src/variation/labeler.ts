import { reviewMoves } from "../analysis/classify";
import type { MoveReview, PositionEval } from "../analysis/types";
import type { Evaluator } from "../review/run";
import { sideToMove } from "../review/run";

export const LINE_DEPTH = 14;

/**
 * Labels moves you try in the editor. Evaluations are cached per position, and searches
 * run one at a time: a UciEngine stops its running search when a new one starts.
 */
export function createLabeler(engine: Evaluator) {
  const evals = new Map<string, Promise<PositionEval>>();
  let queue: Promise<unknown> = Promise.resolve();

  function evaluate(fen: string): Promise<PositionEval> {
    let hit = evals.get(fen);
    if (!hit) {
      const run = queue.then(() => engine.evaluate(fen, LINE_DEPTH));
      queue = run.catch(() => {});
      hit = run;
      evals.set(fen, hit);
      run.catch(() => evals.delete(fen));
    }
    return hit;
  }

  async function label(beforeFen: string, afterFen: string, uci: string): Promise<MoveReview> {
    const [before, after] = await Promise.all([evaluate(beforeFen), evaluate(afterFen)]);
    return reviewMoves([before, after], [uci], sideToMove(beforeFen), { book: false })[0];
  }

  return { label };
}

export type Labeler = ReturnType<typeof createLabeler>;
