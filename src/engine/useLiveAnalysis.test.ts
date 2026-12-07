import { expect, test } from "vitest";
import { LIVE_SEARCH } from "./useLiveAnalysis";

test("live analysis stops at a depth cap instead of searching forever", () => {
  expect(LIVE_SEARCH).toEqual({ multiPv: 3, depth: 30 });
});
