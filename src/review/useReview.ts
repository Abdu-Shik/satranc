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
  // undefined: cache not read yet; null: miss
  const [cached, setCached] = useState<PositionEval[] | null | undefined>(undefined);

  // The cache does not need the engine: a finished review shows even if Stockfish never loads.
  useEffect(() => {
    let cancelled = false;
    void getCachedEvals(gameId).then((evals) => {
      if (cancelled) return;
      const hit = evals && evals.length === fens.length ? evals : null;
      setCached(hit);
      if (hit) setState(buildState(hit, playedUci, "done", sideToMove(fens[0])));
    });
    return () => {
      cancelled = true;
    };
  }, [gameId, fens, playedUci]);

  useEffect(() => {
    if (!engine || cached !== null) return;
    const controller = new AbortController();
    void (async () => {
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
  }, [gameId, fens, playedUci, engine, cached]);

  return state;
}
