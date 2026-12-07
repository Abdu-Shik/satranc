import { describe, expect, test } from "vitest";
import { formatEval, moveAccuracy, scoreToWhiteCp, winPercent } from "./winrate";

describe("winPercent", () => {
  test.each([
    [0, 50],
    [100, 59.1],
    [-100, 40.9],
    [300, 75.11],
    [10000, 100],
  ])("winPercent(%i) ≈ %f", (cp, expected) => {
    expect(winPercent(cp)).toBeCloseTo(expected, 1);
  });
});

describe("moveAccuracy", () => {
  test.each([
    [50, 50, 100],
    [59.1, 50, 66.25],
    [80, 30, 8.53],
    [50, 60, 100],
  ])("moveAccuracy(%f, %f) ≈ %f", (before, after, expected) => {
    expect(moveAccuracy(before, after)).toBeCloseTo(expected, 1);
  });
});

describe("scoreToWhiteCp", () => {
  test("flips centipawns for black to move", () => {
    expect(scoreToWhiteCp({ cp: 50 }, "b")).toBe(-50);
    expect(scoreToWhiteCp({ cp: 50 }, "w")).toBe(50);
  });

  test("maps mate scores to ±10000", () => {
    expect(scoreToWhiteCp({ mate: 3 }, "w")).toBe(10000);
    expect(scoreToWhiteCp({ mate: -2 }, "w")).toBe(-10000);
    expect(scoreToWhiteCp({ mate: 2 }, "b")).toBe(-10000);
  });

  test("mate 0 means the side to move is mated", () => {
    expect(scoreToWhiteCp({ mate: 0 }, "w")).toBe(-10000);
    expect(scoreToWhiteCp({ mate: 0 }, "b")).toBe(10000);
  });
});

describe("formatEval", () => {
  test.each([
    [123, "+1.2"],
    [-40, "-0.4"],
    [0, "0.0"],
    [10000, "+M"],
    [-10000, "-M"],
  ])("formatEval(%i) = %s", (cp, expected) => {
    expect(formatEval(cp)).toBe(expected);
  });
});
