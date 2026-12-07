// Test-only transport: runs the stockfish npm package in-process under Node.
import { createRequire } from "node:module";
import type { UciTransport } from "./uci";

interface NodeStockfish {
  processCommand(cmd: string): void;
  terminate(): void;
}

type InitEngine = (flavor: string, onMessage: (line: string) => void) => NodeStockfish;

export function createNodeTransport(): UciTransport {
  const require = createRequire(import.meta.url);
  const initEngine = require("stockfish") as InitEngine;
  let listener: (line: string) => void = () => {};
  const engine = initEngine("lite-single", (line) => listener(line));
  return {
    send: (cmd) => engine.processCommand(cmd),
    onLine: (cb) => (listener = cb),
    terminate: () => engine.terminate(),
  };
}
