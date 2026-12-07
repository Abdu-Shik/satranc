import "fake-indexeddb/auto";
import { openDB } from "idb";
import { describe, expect, test } from "vitest";
import type { PositionEval } from "../analysis/types";
import {
  getCachedEvals,
  getCachedGame,
  listReviewedIds,
  putCachedEvals,
  putCachedGame,
} from "./cache";

const evals: PositionEval[] = [
  { depth: 18, whiteCp: 20, bestMoveUci: "e2e4", pv: ["e2e4"] },
  { depth: 18, whiteCp: 15, bestMoveUci: "e7e5", pv: ["e7e5"] },
];

describe("review cache", () => {
  test("returns what was stored", async () => {
    await putCachedEvals("g1", evals);
    expect(await getCachedEvals("g1")).toEqual(evals);
  });

  test("misses return null", async () => {
    expect(await getCachedEvals("unknown")).toBeNull();
  });

  test("entries from another cache version are ignored", async () => {
    await putCachedEvals("g2", evals);
    const db = await openDB("satranc");
    await db.put("reviews", { version: 0, evals }, "g2");
    db.close();
    expect(await getCachedEvals("g2")).toBeNull();
  });
});

describe("game cache", () => {
  test("stores and returns a game summary", async () => {
    const game = {
      id: "77",
      url: "https://www.chess.com/game/live/77",
      pgn: "1. e4 *",
      timeClass: "rapid",
      timeControl: "600",
      endTime: 1,
      white: { username: "a", rating: 1, result: "win" },
      black: { username: "b", rating: 1, result: "resigned" },
      month: "2026-11",
    };
    await putCachedGame(game);
    expect(await getCachedGame("77")).toEqual(game);
    expect(await getCachedGame("78")).toBeNull();
  });
});

describe("reviewed ids", () => {
  test("lists games with a stored review", async () => {
    await putCachedEvals("r1", evals);
    await putCachedEvals("r2", evals);
    const ids = await listReviewedIds();
    expect(ids.has("r1")).toBe(true);
    expect(ids.has("r2")).toBe(true);
    expect(ids.has("nope")).toBe(false);
  });
});
