import "fake-indexeddb/auto";
import { openDB } from "idb";
import { describe, expect, test } from "vitest";
import type { PositionEval } from "../analysis/types";
import { getCachedEvals, putCachedEvals } from "./cache";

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
