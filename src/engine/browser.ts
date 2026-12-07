import { UciEngine } from "./uci";

const INIT_TIMEOUT_MS = 20_000;

function engineUrl(): string {
  // Multi-threaded build needs SharedArrayBuffer, which needs cross-origin isolation.
  const file = globalThis.crossOriginIsolated
    ? "stockfish-19-lite.js"
    : "stockfish-19-lite-single.js";
  return `/engine/${file}`;
}

/** Starts Stockfish in a Web Worker and resolves once it answers `readyok`. */
export async function createBrowserEngine(): Promise<UciEngine> {
  const worker = new Worker(engineUrl());
  const engine = new UciEngine({
    send: (cmd) => worker.postMessage(cmd),
    onLine: (cb) => {
      worker.onmessage = (ev: MessageEvent) => {
        if (typeof ev.data === "string") cb(ev.data);
      };
    },
    terminate: () => worker.terminate(),
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const failed = new Promise<never>((_, reject) => {
    worker.onerror = (ev) => reject(new Error(ev.message || "engine worker failed to load"));
    timer = setTimeout(() => reject(new Error("engine did not start in time")), INIT_TIMEOUT_MS);
  });
  try {
    await Promise.race([engine.init(), failed]);
    return engine;
  } catch (err) {
    engine.terminate();
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
