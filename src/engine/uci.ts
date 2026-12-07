import type { PositionEval, Score } from "../analysis/types";
import { scoreToWhiteCp } from "../analysis/winrate";

export interface UciTransport {
  send(cmd: string): void;
  onLine(cb: (line: string) => void): void;
  terminate(): void;
}

export interface EngineInfo {
  depth: number;
  multipv: number;
  /** side-to-move POV */
  score: Score;
  pv: string[];
}

export interface AnalyseOptions {
  /** omit for an infinite search */
  depth?: number;
  multiPv?: number;
}

/** Parses a UCI `info` line; returns null for lines without a score. */
export function parseInfo(line: string): EngineInfo | null {
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== "info") return null;
  let depth: number | null = null;
  let multipv = 1;
  let score: Score | null = null;
  let pv: string[] = [];
  for (let i = 1; i < tokens.length; i++) {
    switch (tokens[i]) {
      case "string":
        return null;
      case "depth":
        depth = Number(tokens[++i]);
        break;
      case "multipv":
        multipv = Number(tokens[++i]);
        break;
      case "score": {
        const kind = tokens[++i];
        const value = Number(tokens[++i]);
        score = kind === "mate" ? { mate: value } : { cp: value };
        break;
      }
      case "pv":
        pv = tokens.slice(i + 1);
        i = tokens.length;
        break;
    }
  }
  if (depth === null || score === null) return null;
  return { depth, multipv, score, pv };
}

class Search {
  readonly buffer: EngineInfo[] = [];
  done = false;
  stopSent = false;
  bestMove: string | null = null;
  #wake: (() => void) | null = null;

  readonly fen: string;
  readonly opts: AnalyseOptions;

  constructor(fen: string, opts: AnalyseOptions) {
    this.fen = fen;
    this.opts = opts;
  }

  push(info: EngineInfo) {
    this.buffer.push(info);
    this.#notify();
  }

  finish() {
    this.done = true;
    this.#notify();
  }

  waitForChange(): Promise<void> {
    return new Promise((resolve) => (this.#wake = resolve));
  }

  #notify() {
    const wake = this.#wake;
    this.#wake = null;
    wake?.();
  }
}

/**
 * One engine, one search at a time. A new search stops the running one and starts
 * after its `bestmove`, so lines from the old position are never seen by the new one.
 */
export class UciEngine {
  readonly #transport: UciTransport;
  #active: Search | null = null;
  #next: Search | null = null;
  #waiters = new Map<string, () => void>();

  constructor(transport: UciTransport) {
    this.#transport = transport;
    transport.onLine((line) => this.#onLine(line));
  }

  async init(): Promise<void> {
    await this.#command("uci", "uciok");
    await this.#command("isready", "readyok");
  }

  analyse(fen: string, opts: AnalyseOptions): AsyncIterable<EngineInfo> {
    const search = new Search(fen, opts);
    this.#schedule(search);
    return {
      [Symbol.asyncIterator]: () => ({
        next: async (): Promise<IteratorResult<EngineInfo>> => {
          while (search.buffer.length === 0 && !search.done) await search.waitForChange();
          const value = search.buffer.shift();
          return value ? { value, done: false } : { value: undefined, done: true };
        },
        return: async (): Promise<IteratorResult<EngineInfo>> => {
          this.#cancel(search);
          return { value: undefined, done: true };
        },
      }),
    };
  }

  async evaluate(fen: string, depth: number): Promise<PositionEval> {
    const search = new Search(fen, { depth, multiPv: 1 });
    this.#schedule(search);
    let last: EngineInfo | null = null;
    while (!search.done || search.buffer.length > 0) {
      if (search.buffer.length === 0) {
        await search.waitForChange();
        continue;
      }
      const info = search.buffer.shift()!;
      if (info.multipv === 1) last = info;
    }
    const turn = fen.split(" ")[1] === "b" ? "b" : "w";
    return {
      depth: last?.depth ?? 0,
      whiteCp: last ? scoreToWhiteCp(last.score, turn) : 0,
      bestMoveUci: search.bestMove,
      pv: last?.pv ?? [],
    };
  }

  stop(): void {
    if (this.#next) {
      this.#next.finish();
      this.#next = null;
    }
    if (this.#active) this.#sendStop(this.#active);
  }

  terminate(): void {
    this.#next?.finish();
    this.#active?.finish();
    this.#next = this.#active = null;
    this.#transport.terminate();
  }

  #command(cmd: string, reply: string): Promise<void> {
    return new Promise((resolve) => {
      this.#waiters.set(reply, resolve);
      this.#transport.send(cmd);
    });
  }

  #schedule(search: Search) {
    if (!this.#active) {
      this.#start(search);
      return;
    }
    this.#next?.finish();
    this.#next = search;
    this.#sendStop(this.#active);
  }

  #cancel(search: Search) {
    if (search === this.#next) {
      this.#next = null;
      search.finish();
    } else if (search === this.#active) {
      this.#sendStop(search);
    }
  }

  #sendStop(search: Search) {
    if (search.stopSent) return;
    search.stopSent = true;
    this.#transport.send("stop");
  }

  #start(search: Search) {
    this.#active = search;
    this.#transport.send(`setoption name MultiPV value ${search.opts.multiPv ?? 1}`);
    this.#transport.send(`position fen ${search.fen}`);
    this.#transport.send(search.opts.depth ? `go depth ${search.opts.depth}` : "go infinite");
  }

  #onLine(line: string) {
    const waiter = this.#waiters.get(line.trim());
    if (waiter) {
      this.#waiters.delete(line.trim());
      waiter();
      return;
    }
    if (line.startsWith("bestmove")) {
      const search = this.#active;
      if (!search) return;
      const move = line.split(/\s+/)[1];
      search.bestMove = move && move !== "(none)" ? move : null;
      search.finish();
      this.#active = null;
      const next = this.#next;
      this.#next = null;
      if (next) this.#start(next);
      return;
    }
    const info = parseInfo(line);
    if (info && this.#active) this.#active.push(info);
  }
}
