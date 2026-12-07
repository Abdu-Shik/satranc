import { expect, test } from "vitest";
import { lineFrom, movePrefix, toRows } from "./rows";
import { addMove, parsePgn } from "./tree";

test("toRows pairs white and black moves by move number", () => {
  const { mainline } = parsePgn("1. e4 e5 2. Nf3 *");
  const rows = toRows(mainline.slice(1));
  expect(rows.map((r) => [r.no, r.white?.san, r.black?.san])).toEqual([
    [1, "e4", "e5"],
    [2, "Nf3", undefined],
  ]);
});

test("toRows handles a line starting with black", () => {
  const { mainline } = parsePgn("1. e4 e5 2. Nf3 *");
  const rows = toRows(mainline.slice(2));
  expect(rows.map((r) => [r.no, r.white?.san, r.black?.san])).toEqual([
    [1, undefined, "e5"],
    [2, "Nf3", undefined],
  ]);
});

test("movePrefix numbers white moves and black moves that start a line", () => {
  const { mainline } = parsePgn("1. e4 e5 2. Nf3 *");
  expect(movePrefix(mainline[1], false)).toBe("1.");
  expect(movePrefix(mainline[2], true)).toBe("1...");
  expect(movePrefix(mainline[2], false)).toBe("");
});

test("lineFrom follows first children", () => {
  const { mainline } = parsePgn("1. e4 e5 *");
  const v = addMove(mainline[1], "d7", "d5")!;
  const v2 = addMove(v, "e4", "d5")!;
  expect(lineFrom(v)).toEqual([v, v2]);
});
