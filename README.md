# satranc

Review your Chess.com games in the browser with Stockfish.

- Enter a Chess.com username and pick a game.
- Every move gets a label (book, best, good, inaccuracy, mistake, blunder), and each
  side gets an accuracy score and an eval graph.
- Drag pieces to try your own moves: they become variations, analysed live with the
  engine's top 3 lines.

Everything runs client-side: games come from the public
[Chess.com published-data API](https://www.chess.com/news/view/published-data-api), and
analysis uses the Stockfish 19 lite WASM build in a Web Worker. Finished reviews are
cached in IndexedDB.

## Develop

Requires Node 22+ and pnpm.

```sh
pnpm install      # also copies the Stockfish files into public/engine
pnpm dev          # http://localhost:5173
pnpm test         # unit + engine integration tests (Vitest)
pnpm e2e          # browser tests (Playwright; run `pnpm exec playwright install chromium` once)
pnpm lint         # oxlint
pnpm fmt          # oxfmt
```

Keys on the review page: ←/→ step, ↑/↓ start/end, `f` flip the board.

## Deploy

`pnpm build` writes a static site to `dist/`. Vercel (`vercel.json`) and Netlify
(`public/_headers`, `public/_redirects`) configs are included. They send the
`Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` headers that the
multi-threaded engine needs. Without them the app falls back to the single-threaded
engine automatically.

## License

GPL-3.0, because Stockfish and chessground are GPL-licensed.
