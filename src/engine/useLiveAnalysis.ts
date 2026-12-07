import { useEffect, useState } from "react";
import type { EngineInfo, UciEngine } from "./uci";

const FLUSH_MS = 150;

/** Latest line per multipv (up to 3) for fen, deepening until fen changes. */
export function useLiveAnalysis(
  engine: UciEngine | null,
  fen: string,
  enabled: boolean,
): EngineInfo[] {
  const [state, setState] = useState<{ fen: string; lines: EngineInfo[] }>({ fen: "", lines: [] });

  useEffect(() => {
    if (!engine || !enabled) return;
    let cancelled = false;
    const iterator = engine.analyse(fen, { multiPv: 3 })[Symbol.asyncIterator]();
    const latest: EngineInfo[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      timer = null;
      if (!cancelled) setState({ fen, lines: latest.filter(Boolean) });
    };
    void (async () => {
      for (;;) {
        const step = await iterator.next();
        if (step.done || cancelled) break;
        latest[step.value.multipv - 1] = step.value;
        timer ??= setTimeout(flush, FLUSH_MS);
      }
    })();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      void iterator.return?.();
    };
  }, [engine, fen, enabled]);

  return state.fen === fen ? state.lines : [];
}
