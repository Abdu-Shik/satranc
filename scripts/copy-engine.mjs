// Copies the Stockfish lite WASM builds into public/engine so Vite serves them as static files.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const binDir = join(dirname(require.resolve("stockfish/package.json")), "bin");
const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "engine");

mkdirSync(outDir, { recursive: true });
for (const name of ["stockfish-19-lite", "stockfish-19-lite-single"]) {
  for (const ext of [".js", ".wasm"]) {
    copyFileSync(join(binDir, name + ext), join(outDir, name + ext));
  }
}
console.log(`copied stockfish lite builds to ${outDir}`);
