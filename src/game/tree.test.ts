import { describe, expect, test } from "vitest";
import { addMove, deleteNode, isMainline, parsePgn, PgnError, pathTo, uciToSan } from "./tree";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("parsePgn", () => {
  test("builds the main line from a PGN", () => {
    const { mainline, root } = parsePgn("1. e4 e5 2. Nf3 *");
    expect(mainline).toHaveLength(4);
    expect(mainline[0]).toBe(root);
    expect(root.fen).toBe(START);
    expect(mainline[1].uci).toBe("e2e4");
    expect(mainline[2].ply).toBe(2);
    expect(mainline[3].san).toBe("Nf3");
    expect(mainline[3].parent).toBe(mainline[2]);
  });

  test("returns the PGN headers", () => {
    const { headers } = parsePgn('[White "alice"]\n[Black "bob"]\n\n1. e4 *');
    expect(headers.White).toBe("alice");
    expect(headers.Black).toBe("bob");
  });

  test("starts from the FEN header when the game has a set-up position", () => {
    const fen = "4k3/8/8/8/8/8/8/4K2R w - - 0 1";
    const { root, mainline } = parsePgn(`[SetUp "1"]\n[FEN "${fen}"]\n\n1. Rh2 *`);
    expect(root.fen).toBe(fen);
    expect(mainline[1].san).toBe("Rh2");
  });

  test("throws PgnError on an illegal move", () => {
    expect(() => parsePgn("1. e4 e9")).toThrow(PgnError);
  });
});

describe("addMove", () => {
  test("creates a variation and reuses it on repeat", () => {
    const { mainline } = parsePgn("1. e4 e5 2. Nf3 *");
    const variation = addMove(mainline[1], "d7", "d5");
    expect(variation).not.toBeNull();
    expect(mainline[1].children).toHaveLength(2);
    expect(variation!.san).toBe("d5");
    expect(isMainline(variation!)).toBe(false);
    expect(addMove(mainline[1], "d7", "d5")).toBe(variation);
  });

  test("returns the existing main-line child for the game move", () => {
    const { mainline } = parsePgn("1. e4 e5 2. Nf3 *");
    expect(addMove(mainline[1], "e7", "e5")).toBe(mainline[2]);
  });

  test("returns null for an illegal move", () => {
    const { root } = parsePgn("1. e4 *");
    expect(addMove(root, "e2", "e5")).toBeNull();
  });

  test("auto-promotes to a queen", () => {
    const { root } = parsePgn('[SetUp "1"]\n[FEN "8/P7/8/8/8/8/8/k6K w - - 0 1"]\n\n*');
    expect(addMove(root, "a7", "a8")!.san).toBe("a8=Q+");
  });
});

describe("deleteNode", () => {
  test("removes a variation", () => {
    const { mainline } = parsePgn("1. e4 e5 *");
    const variation = addMove(mainline[1], "d7", "d5")!;
    deleteNode(variation);
    expect(mainline[1].children).toEqual([mainline[2]]);
  });

  test("refuses to delete a main-line node", () => {
    const { mainline } = parsePgn("1. e4 e5 *");
    expect(() => deleteNode(mainline[2])).toThrow();
    expect(() => deleteNode(mainline[0])).toThrow();
  });
});

describe("helpers", () => {
  test("pathTo walks from root to node", () => {
    const { mainline } = parsePgn("1. e4 e5 *");
    const variation = addMove(mainline[2], "g1", "f3")!;
    expect(pathTo(variation)).toEqual([...mainline, variation]);
  });

  test("a move played after the game's last move is a variation", () => {
    const { mainline } = parsePgn("1. e4 e5 *");
    const extra = addMove(mainline[2], "g1", "f3")!;
    expect(isMainline(extra)).toBe(false);
  });

  test("isMainline is true along the game", () => {
    const { mainline } = parsePgn("1. e4 e5 *");
    expect(mainline.every(isMainline)).toBe(true);
  });

  test("uciToSan converts a UCI move", () => {
    expect(uciToSan(START, "g1f3")).toBe("Nf3");
  });
});
