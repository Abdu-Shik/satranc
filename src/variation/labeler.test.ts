import { describe, expect, test } from "vitest";
import type { PositionEval } from "../analysis/types";
import { createLabeler } from "./labeler";

const W = "start w - - 0 1";
const B = "after b - - 0 1";

function fakeEvaluator(evals: Record<string, Partial<PositionEval>>) {
  const calls: string[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  return {
    calls,
    maxInFlight: () => maxInFlight,
    evaluator: {
      async evaluate(fen: string, depth: number): Promise<PositionEval> {
        calls.push(`${fen}@${depth}`);
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((r) => setTimeout(r, 5));
        inFlight--;
        return { depth, whiteCp: 0, bestMoveUci: null, pv: [], ...evals[fen] };
      },
    },
  };
}

describe("createLabeler", () => {
  test("labels a move from the evals of the positions before and after it at depth 14", async () => {
    const f = fakeEvaluator({ [W]: { whiteCp: 300, bestMoveUci: "g1f3" }, [B]: { whiteCp: -300 } });
    const review = await createLabeler(f.evaluator).label(W, B, "h2h3");
    expect(review.label).toBe("blunder");
    expect(review.bestMoveUci).toBe("g1f3");
    expect(f.calls).toEqual([`${W}@14`, `${B}@14`]);
  });

  test("never labels a tried move as book", async () => {
    const f = fakeEvaluator({ [W]: { whiteCp: 20, bestMoveUci: "a1a2" }, [B]: { whiteCp: 20 } });
    expect((await createLabeler(f.evaluator).label(W, B, "e2e4")).label).toBe("good");
  });

  test("runs one search at a time and caches positions", async () => {
    const f = fakeEvaluator({});
    const labeler = createLabeler(f.evaluator);
    const C = "other b - - 0 1";
    await Promise.all([labeler.label(W, B, "e2e4"), labeler.label(W, C, "d2d4")]);
    expect(f.maxInFlight()).toBe(1);
    expect(f.calls).toEqual([`${W}@14`, `${B}@14`, `${C}@14`]);
  });

  test("a black move is judged from black's side", async () => {
    const f = fakeEvaluator({ [B]: { whiteCp: 0 }, [W]: { whiteCp: 300 } });
    expect((await createLabeler(f.evaluator).label(B, W, "e7e5")).label).toBe("mistake");
  });
});
