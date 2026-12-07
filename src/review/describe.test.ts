import { describe, expect, test } from "vitest";
import { describeResult, moveVerdict } from "./describe";

const side = (result: string) => ({ username: "x", rating: 1, result });

describe("describeResult", () => {
  test("white wins by checkmate", () => {
    expect(describeResult(side("win"), side("checkmated"), 7)).toEqual({
      score: "1–0",
      reason: "checkmate · move 4",
    });
  });

  test("black wins on time", () => {
    expect(describeResult(side("timeout"), side("win"), 40).score).toBe("0–1");
    expect(describeResult(side("timeout"), side("win"), 40).reason).toBe("time · move 20");
  });

  test("draws", () => {
    expect(describeResult(side("agreed"), side("agreed"), 30)).toEqual({
      score: "½–½",
      reason: "draw agreed · move 15",
    });
    expect(describeResult(side("stalemate"), side("stalemate"), 1).reason).toBe(
      "stalemate · move 1",
    );
  });

  test("a game with no moves has no move number", () => {
    expect(describeResult(side("win"), side("abandoned"), 0).reason).toBe("abandonment");
  });
});

describe("moveVerdict", () => {
  test("an error names the better move", () => {
    expect(moveVerdict("3... Nf6", "blunder", "g6", "-0.3")).toEqual({
      title: "3... Nf6 is a blunder",
      detail: "Better was g6 (-0.3).",
    });
    expect(moveVerdict("12. Bd3", "inaccuracy", "Re1", "+0.8").title).toBe(
      "12. Bd3 is an inaccuracy",
    );
  });

  test("good moves get a title only", () => {
    expect(moveVerdict("4. Qxf7#", "best", null, null)).toEqual({
      title: "4. Qxf7# is the best move",
      detail: null,
    });
    expect(moveVerdict("1. e4", "book", null, null).title).toBe("1. e4 is a book move");
    expect(moveVerdict("2. Bc4", "good", null, null).title).toBe("2. Bc4 is a good move");
  });
});

describe("moveVerdict without an eval", () => {
  test("names the better move alone", () => {
    expect(moveVerdict("4. Qf3", "mistake", "Nf3", null).detail).toBe("Better was Nf3.");
  });
});
