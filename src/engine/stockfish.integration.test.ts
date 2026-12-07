import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { reviewMoves } from "../analysis/classify";
import { createNodeTransport } from "./node-transport";
import { UciEngine } from "./uci";

describe("real stockfish", { timeout: 30_000 }, () => {
  let engine: UciEngine;

  beforeAll(async () => {
    engine = new UciEngine(createNodeTransport());
    await engine.init();
  }, 30_000);

  afterAll(() => engine.terminate());

  test("finds a back-rank mate in one", async () => {
    const result = await engine.evaluate("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", 12);
    expect(result.bestMoveUci).toBe("a1a8");
    expect(result.whiteCp).toBe(10000);
  });

  test("labels missing a free queen as a blunder", async () => {
    const before = await engine.evaluate(
      "rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
      12,
    );
    const after = await engine.evaluate(
      "rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N1P/PPPP1PP1/RNBQKB1R b KQkq - 0 3",
      12,
    );
    expect(before.bestMoveUci).toBe("f3h4");
    expect(reviewMoves([before, after], ["h2h3"])[0].label).toBe("blunder");
  });

  test("a checkmated position finishes with no best move", async () => {
    // after 1. f3 e5 2. g4 Qh4#
    const result = await engine.evaluate(
      "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3",
      12,
    );
    expect(result.bestMoveUci).toBeNull();
    expect(result.whiteCp).toBe(-10000);
  });
});
