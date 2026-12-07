import { describe, expect, test } from "vitest";
import month from "./fixtures/month.json";
import {
  filterByTimeClass,
  formatMonth,
  formatTimeControl,
  opponentOf,
  outcomeFor,
  timeClassLabel,
} from "./format";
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

describe("list helpers", () => {
  test("formatMonth names the month", () => {
    expect(formatMonth("2026-11")).toBe("November 2026");
    expect(formatMonth("2026-01")).toBe("January 2026");
  });

  test("filterByTimeClass keeps all or one class", () => {
    const games = [summary(0), { ...summary(2), timeClass: "blitz" }];
    expect(filterByTimeClass(games, "all")).toHaveLength(2);
    expect(filterByTimeClass(games, "blitz").map((g) => g.timeClass)).toEqual(["blitz"]);
    expect(filterByTimeClass(games, "bullet")).toEqual([]);
  });

  test("timeClassLabel capitalizes", () => {
    expect(timeClassLabel("rapid")).toBe("Rapid");
  });
});
