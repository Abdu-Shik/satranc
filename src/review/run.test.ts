import { describe, expect, test } from "vitest";
import type { PositionEval } from "../analysis/types";
import { buildState, runReview } from "./run";
import type { Evaluator, ReviewState } from "./run";

const FENS = ["fen0 w", "fen1 b", "fen2 w"];
const UCI = ["e2e4", "e7e5"];

function fakeEvaluator(onCall?: (n: number) => void) {
  const calls: [string, number][] = [];
  const evaluator: Evaluator = {
    async evaluate(fen, depth): Promise<PositionEval> {
      calls.push([fen, depth]);
      onCall?.(calls.length);
      return { depth, whiteCp: 10 * calls.length, bestMoveUci: "a1a2", pv: ["a1a2"] };
    },
  };
  return { evaluator, calls };
}

describe("runReview", () => {
  test("runs a depth-12 pass, then a depth-18 pass, then finishes", async () => {
    const { evaluator, calls } = fakeEvaluator();
    const final = await runReview(FENS, UCI, evaluator, () => {}, new AbortController().signal);
    expect(calls).toEqual([
      ["fen0 w", 12],
      ["fen1 b", 12],
      ["fen2 w", 12],
      ["fen0 w", 18],
      ["fen1 b", 18],
      ["fen2 w", 18],
    ]);
    expect(final.pass).toBe("done");
    expect(final.evals.every((e) => e?.depth === 18)).toBe(true);
    expect(final.moves).toHaveLength(2);
    expect(final.moves.every(Boolean)).toBe(true);
  });

  test("reports a move's review as soon as both of its positions are evaluated", async () => {
    const updates: ReviewState[] = [];
    const { evaluator } = fakeEvaluator();
    await runReview(FENS, UCI, evaluator, (s) => updates.push(s), new AbortController().signal);
    const early = updates.find((s) => s.moves[0] !== undefined)!;
    expect(early.pass).toBe("fast");
    expect(early.evals[2]).toBeUndefined();
    expect(updates.some((s) => s.pass === "deep")).toBe(true);
    expect(updates.at(-1)!.pass).toBe("done");
  });

  test("stops when aborted", async () => {
    const controller = new AbortController();
    const { evaluator, calls } = fakeEvaluator((n) => n === 1 && controller.abort());
    await expect(
      runReview(FENS, UCI, evaluator, () => {}, controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(1);
  });
});

describe("buildState", () => {
  test("a game with no moves has empty moves and null accuracy", () => {
    const state = buildState([{ depth: 18, whiteCp: 20, bestMoveUci: "e2e4", pv: [] }], [], "done");
    expect(state.moves).toEqual([]);
    expect(state.summary.white.accuracy).toBeNull();
  });
});

describe("first mover", () => {
  test("runReview credits ply 1 to black when the first position has black to move", async () => {
    const { evaluator } = fakeEvaluator();
    const final = await runReview(
      ["start b", "after1 w"],
      ["e7e5"],
      evaluator,
      () => {},
      new AbortController().signal,
    );
    expect(final.summary.black.accuracy).not.toBeNull();
    expect(final.summary.white.accuracy).toBeNull();
  });
});
