import { describe, expect, test } from "vitest";
import month from "./fixtures/month.json";
import { formatTimeControl, opponentOf, outcomeFor } from "./format";
import type { GameSummary } from "./types";

function summary(i: number): GameSummary {
  const g = month.games[i];
  return {
    id: "x",
    url: g.url,
    pgn: g.pgn,
    timeClass: g.time_class,
    timeControl: g.time_control,
    endTime: 0,
    white: g.white,
    black: g.black,
    month: "2026-11",
  };
}

describe("format", () => {
  test("outcome is from the player's side, case-insensitive", () => {
    expect(outcomeFor(summary(2), "Hikaru")).toBe("win");
    expect(outcomeFor(summary(2), "friend")).toBe("loss");
    expect(
      outcomeFor({ ...summary(2), white: { ...summary(2).white, result: "agreed" } }, "hikaru"),
    ).toBe("draw");
  });

  test("opponent is the other side", () => {
    expect(opponentOf(summary(0), "hikaru").username).toBe("friend");
  });

  test.each([
    ["600", "10 min"],
    ["180+2", "3+2"],
    ["90", "1.5 min"],
    ["1/86400", "daily"],
  ])("formatTimeControl(%s) = %s", (tc, text) => {
    expect(formatTimeControl(tc)).toBe(text);
  });
});
