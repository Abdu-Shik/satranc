import { useEffect, useState } from "react";
import type { PositionEval } from "../analysis/types";
import type { UciEngine } from "../engine/uci";
import { getCachedEvals, putCachedEvals } from "./cache";
import { buildState, runReview, sideToMove } from "./run";
import type { ReviewState } from "./run";

/** Cached review if there is one, otherwise a fast pass then a deep pass. */
export function useReview(
  gameId: string,
  fens: string[],
  playedUci: string[],
  engine: UciEngine | null,
): ReviewState | null {
  const [state, setState] = useState<ReviewState | null>(null);

  useEffect(() => {
    if (!engine) return;
    const controller = new AbortController();
    void (async () => {
      const cached = await getCachedEvals(gameId);
      if (controller.signal.aborted) return;
      if (cached && cached.length === fens.length) {
        setState(buildState(cached, playedUci, "done", sideToMove(fens[0])));
        return;
      }
      try {
        const final = await runReview(fens, playedUci, engine, setState, controller.signal);
        await putCachedEvals(gameId, final.evals as PositionEval[]);
      } catch (err) {
        if ((err as Error).name !== "AbortError") throw err;
      }
    })();
    return () => {
      controller.abort();
      engine.stop();
    };
  }, [gameId, fens, playedUci, engine]);

  return state;
}
