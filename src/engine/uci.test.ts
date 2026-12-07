import { describe, expect, test } from "vitest";
import { parseInfo, UciEngine } from "./uci";
import type { EngineInfo, UciTransport } from "./uci";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const OTHER = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

class FakeTransport implements UciTransport {
  sent: string[] = [];
  terminated = false;
  #listener: (line: string) => void = () => {};
  send(cmd: string) {
    this.sent.push(cmd);
  }
  onLine(cb: (line: string) => void) {
    this.#listener = cb;
  }
  terminate() {
    this.terminated = true;
  }
  push(...lines: string[]) {
    for (const line of lines) this.#listener(line);
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

async function collect(it: AsyncIterable<EngineInfo>): Promise<EngineInfo[]> {
  const out: EngineInfo[] = [];
  for await (const info of it) out.push(info);
  return out;
}

describe("parseInfo", () => {
  test("parses depth, multipv, cp score and pv", () => {
    expect(
      parseInfo("info depth 10 seldepth 14 multipv 1 score cp 34 nodes 1 pv e2e4 e7e5"),
    ).toEqual({
      depth: 10,
      multipv: 1,
      score: { cp: 34 },
      pv: ["e2e4", "e7e5"],
    });
  });

  test("parses mate scores and defaults multipv to 1", () => {
    expect(parseInfo("info depth 5 score mate -2 pv h7h8")).toEqual({
      depth: 5,
      multipv: 1,
      score: { mate: -2 },
      pv: ["h7h8"],
    });
  });

  test("accepts a score without pv (mated position)", () => {
    expect(parseInfo("info depth 0 score mate 0")).toEqual({
      depth: 0,
      multipv: 1,
      score: { mate: 0 },
      pv: [],
    });
  });

  test("ignores lines without a score", () => {
    expect(parseInfo("info string NNUE evaluation enabled")).toBeNull();
    expect(parseInfo("info depth 3 currmove e2e4 currmovenumber 1")).toBeNull();
    expect(parseInfo("readyok")).toBeNull();
  });
});

describe("UciEngine", () => {
  test("init waits for uciok and readyok", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    let ready = false;
    const p = engine.init().then(() => (ready = true));
    expect(t.sent).toEqual(["uci"]);
    t.push("id name Stockfish", "uciok");
    await tick();
    expect(t.sent).toEqual(["uci", "isready"]);
    expect(ready).toBe(false);
    t.push("readyok");
    await p;
    expect(ready).toBe(true);
  });

  test("analyse sends multipv, position and go, and ends on bestmove", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const result = collect(engine.analyse(START, { depth: 12, multiPv: 3 }));
    await tick();
    expect(t.sent).toEqual([
      "setoption name MultiPV value 3",
      `position fen ${START}`,
      "go depth 12",
    ]);
    t.push(
      "info depth 1 multipv 1 score cp 20 pv e2e4",
      "info string ignored",
      "info depth 1 multipv 2 score cp 10 pv d2d4",
      "bestmove e2e4 ponder e7e5",
    );
    const infos = await result;
    expect(infos.map((i) => i.pv[0])).toEqual(["e2e4", "d2d4"]);
  });

  test("analyse without depth searches infinitely", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const it = engine.analyse(START, {})[Symbol.asyncIterator]();
    void it.next();
    await tick();
    expect(t.sent.at(-1)).toBe("go infinite");
  });

  test("evaluate returns a white-POV eval with the best move", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const p = engine.evaluate(OTHER, 12);
    await tick();
    t.push(
      "info depth 11 score cp 40 pv e7e5",
      "info depth 12 score cp 30 pv e7e5 g1f3",
      "bestmove e7e5",
    );
    expect(await p).toEqual({ depth: 12, whiteCp: -30, bestMoveUci: "e7e5", pv: ["e7e5", "g1f3"] });
  });

  test("a mated position ends on bestmove (none)", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const p = engine.evaluate(START, 12);
    await tick();
    t.push("info depth 0 score mate 0", "bestmove (none)");
    expect(await p).toEqual({ depth: 0, whiteCp: -10000, bestMoveUci: null, pv: [] });
  });

  test("a new search stops the old one and never sees its lines", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const a = collect(engine.analyse(START, {}));
    await tick();
    t.push("info depth 5 score cp 11 pv e2e4");

    const bInfos: EngineInfo[] = [];
    const b = (async () => {
      for await (const info of engine.analyse(OTHER, {})) {
        bInfos.push(info);
        if (info.depth === 7) break;
      }
    })();
    await tick();
    expect(t.sent.at(-1)).toBe("stop");
    expect(t.sent.filter((c) => c.startsWith("position"))).toHaveLength(1);

    // late line from A, before A's bestmove
    t.push("info depth 6 score cp 12 pv d2d4", "bestmove e2e4");
    const aInfos = await a;
    expect(aInfos.map((i) => i.depth)).toEqual([5, 6]);
    await tick();
    expect(t.sent.slice(-2)).toEqual([`position fen ${OTHER}`, "go infinite"]);

    t.push("info depth 7 score cp -20 pv e7e5");
    await b;
    expect(bInfos.map((i) => i.depth)).toEqual([7]);
  });

  test("breaking out of an infinite search sends stop", async () => {
    const t = new FakeTransport();
    const engine = new UciEngine(t);
    const run = (async () => {
      for await (const info of engine.analyse(START, {})) {
        if (info.depth === 2) break;
      }
    })();
    await tick();
    t.push("info depth 2 score cp 1 pv e2e4");
    await run;
    expect(t.sent.at(-1)).toBe("stop");
  });
});
