import { describe, expect, test } from "vitest";
import { reviewMoves, summarize } from "./classify";
import type { MoveReview, PositionEval } from "./types";

function ev(whiteCp: number, bestMoveUci: string | null = "a1a2"): PositionEval {
  return { depth: 12, whiteCp, bestMoveUci, pv: bestMoveUci ? [bestMoveUci] : [] };
}

/** Builds evals where evals[i].bestMoveUci is never the played move unless stated. */
function labels(cps: number[], played: string[], best: (string | null)[] = [], book = false) {
  const evals = cps.map((cp, i) => ev(cp, best[i] ?? "z9z9"));
  return reviewMoves(evals, played, "w", { book }).map((r) => r.label);
}

describe("reviewMoves", () => {
  test("with book on, opening moves inside ±30 cp are book", () => {
    expect(labels([20, 25], ["e2e4"], [], true)).toEqual(["book"]);
  });

  test("book stops at the first move leaving the ±30 window and never resumes", () => {
    const result = labels([20, 25, 80, 20], ["e2e4", "e7e5", "g1f3"], [], true);
    expect(result[0]).toBe("book");
    expect(result[1]).not.toBe("book");
    expect(result[2]).not.toBe("book");
  });

  test("white losing 50 win% is a blunder", () => {
    // white move at ply 1, from +300 to -300
    expect(labels([300, -300], ["e2e4"])).toEqual(["blunder"]);
  });

  test("black thresholds use black's point of view", () => {
    // ply 2 is black: 0 → +300 for white is a mistake for black (Δ ≈ 25.1)
    expect(labels([200, 0, 300], ["e2e4", "e7e5"])[1]).toBe("mistake");
    // 0 → +120 (Δ ≈ 10.9) is an inaccuracy
    expect(labels([200, 0, 120], ["e2e4", "e7e5"])[1]).toBe("inaccuracy");
    // 0 → +100 (Δ ≈ 9.1) is good
    expect(labels([200, 0, 100], ["e2e4", "e7e5"])[1]).toBe("good");
  });

  test("playing the engine's top move is best", () => {
    expect(labels([200, 150], ["e2e4"], ["e2e4"])).toEqual(["best"]);
  });

  test("delivering mate with the top move is best", () => {
    expect(labels([10000, 10000], ["d1h5"], ["d1h5"])).toEqual(["best"]);
  });

  test("reports win drop, accuracy and the engine move", () => {
    const [review] = reviewMoves([ev(300, "g1f3"), ev(-300)], ["e2e4"]);
    expect(review.ply).toBe(1);
    expect(review.winDrop).toBeCloseTo(50.2, 0);
    expect(review.accuracy).toBeLessThan(15);
    expect(review.bestMoveUci).toBe("g1f3");
  });

  test("needs exactly one more eval than moves", () => {
    expect(() => reviewMoves([ev(0)], ["e2e4"])).toThrow();
  });
});

describe("summarize", () => {
  function review(ply: number, label: MoveReview["label"], accuracy: number): MoveReview {
    return { ply, label, accuracy, winDrop: 0, bestMoveUci: null };
  }

  test("an empty game has no accuracy", () => {
    const s = summarize([]);
    expect(s.white.accuracy).toBeNull();
    expect(s.black.accuracy).toBeNull();
    expect(s.white.counts.blunder).toBe(0);
  });

  test("a side without moves has null accuracy, never NaN", () => {
    const s = summarize([review(1, "best", 90)]);
    expect(s.white.accuracy).toBe(90);
    expect(s.black.accuracy).toBeNull();
  });

  test("averages accuracy and counts labels per side", () => {
    const s = summarize([
      review(1, "best", 100),
      review(2, "blunder", 10),
      review(3, "mistake", 50),
      review(4, "blunder", 20),
    ]);
    expect(s.white.accuracy).toBe(75);
    expect(s.black.accuracy).toBe(15);
    expect(s.black.counts.blunder).toBe(2);
    expect(s.white.counts.mistake).toBe(1);
  });
});

describe("games starting with black to move", () => {
  test("ply 1 is black's move when firstMover is b", () => {
    // black to move, eval goes from 0 to +300 for white: a mistake by black
    const evals = [ev(0), ev(300)];
    const [review] = reviewMoves(evals, ["e7e5"], "b");
    expect(review.label).toBe("mistake");
  });

  test("summarize puts ply 1 on black's side when black moved first", () => {
    const s = summarize(
      [
        { ply: 1, label: "blunder", accuracy: 10, winDrop: 40, bestMoveUci: null },
        { ply: 2, label: "best", accuracy: 100, winDrop: 0, bestMoveUci: null },
      ],
      "b",
    );
    expect(s.black.counts.blunder).toBe(1);
    expect(s.white.accuracy).toBe(100);
  });
});

describe("book option", () => {
  test("book labels are off by default", () => {
    const [review] = reviewMoves([ev(20, "e2e4"), ev(25)], ["e2e4"]);
    expect(review.label).toBe("best");
  });
});
