# satranc — design

Date: 2026-12-07

## Goal

A public static website where anyone enters a Chess.com username, picks one of
their games, and gets:

1. **Game review** — per-move labels (best / good / inaccuracy / mistake /
   blunder / book), eval graph, accuracy % per side.
2. **Live editor** — play alternative moves on the board from any position,
   with live engine analysis of the resulting positions.

Audience: the author and friends. No accounts, no backend.

## Non-goals (v1)

- "Brilliant" / "Great" move labels.
- Real opening book.
- Saving or sharing variations.
- Cross-game pattern statistics.
- Variants (Chess960, bughouse, etc.).

## Tooling

| Concern         | Choice                                   |
| --------------- | ---------------------------------------- |
| Runtime         | Node 22                                  |
| Package manager | pnpm                                     |
| Build / dev     | Vite                                     |
| UI              | React + TypeScript (strict)              |
| Styling         | Tailwind CSS v4 (`@tailwindcss/vite`)    |
| Lint            | oxlint                                   |
| Format          | oxfmt                                    |
| Routing         | React Router                             |
| Board           | chessground                              |
| Rules / PGN     | chess.js                                 |
| Engine          | Stockfish WASM (`stockfish` npm package) |
| Unit tests      | Vitest                                   |
| E2E tests       | Playwright                               |
| Hosting         | Vercel or Netlify (static `dist/`)       |

License: Stockfish and chessground are GPL-3.0, so the repository is GPL-3.0.

## Architecture

Fully client-side. Three units with narrow interfaces:

### Chess.com client (`src/chesscom/`)

- `getArchives(username): Promise<string[]>` — monthly archive URLs, newest
  first. Source: `https://api.chess.com/pub/player/{username}/games/archives`.
- `getMonthGames(archiveUrl): Promise<GameSummary[]>` — games in one month,
  filtered to `rules === "chess"`; also returns the hidden-variant count.
- Requests are serialized (one in flight). On HTTP 429: wait 2 s, retry once,
  then throw `RateLimitedError`. HTTP 404 on the player throws
  `PlayerNotFoundError`.
- Game ID = last path segment of the game's `url` field.

### Engine (`src/engine/`)

- Stockfish runs in a Web Worker. A wrapper speaks UCI and exposes
  `analyse(fen, { depth, multiPv }): AsyncIterable<EngineInfo>` and
  `stop()`. `EngineInfo` = `{ depth, multipv, scoreCp | mate, pv: string[] }`.
- Requests are queued; a new request on the live engine cancels the previous
  one (`stop`).
- Two instances: **review engine** (batch passes over the game) and **live
  engine** (editor positions). Trying moves never stalls the review.
- Multi-threaded build when `crossOriginIsolated` is true (COOP/COEP headers
  configured on the host); otherwise the single-threaded build.

### Analysis (`src/analysis/`) — pure functions, no I/O

- `winPercent(cp) = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`. Mate
  scores map to ±10000 cp before conversion.
- `moveAccuracy(winBefore, winAfter) = 103.1668 * exp(-0.04354 * (winBefore - winAfter)) - 3.1669`,
  clamped to [0, 100]; win% measured from the mover's side.
- `classify(move)` using the mover's win% drop Δ:
  - **best**: played move equals engine top move.
  - **book**: from move 1 while the eval stays within ±30 cp and the move is
    not a mistake or blunder; stops at the first move leaving that window.
  - **blunder** Δ ≥ 30, **mistake** Δ ≥ 20, **inaccuracy** Δ ≥ 10,
    **good** otherwise.
- Side accuracy = mean of that side's move accuracies.

### UI (`src/ui/`, `src/routes/`)

Routes, all shareable:

- `/` — username input.
- `/u/:username` — game list, newest month first, loads older months on
  demand. Row: opponent + rating, result, time control, date.
- `/u/:username/game/:gameId` — review page.

Review page layout (desktop, three columns; mobile stacks board first,
full width):

```
┌─────────────┬──────────────┬──────────────┐
│ eval bar +  │ move list    │ summary:     │
│ board       │ with labels  │ accuracy W/B │
│             │ + variations │ label counts │
├─────────────┴──────────────┴──────────────┤
│ eval graph (click = jump to move)          │
└────────────────────────────────────────────┘
```

- Board: chessground, draggable pieces, green arrow for engine best move in
  the current position, label badge on the destination square of the last
  move. Text line under board for errors: "Better was Nf3 (+1.2)".
- Eval bar: vertical strip left of board.
- Keys: ←/→ step, ↑/↓ start/end, `f` flip.

## Data flow

1. Review page loads the game's PGN (from the month archive; cached).
2. If IndexedDB holds a finished review for `gameId`, render it and stop.
3. **Fast pass**: review engine analyses every position at depth 12, in order;
   labels and graph points fill in progressively.
4. **Deep pass**: re-analyse every position at depth 18; labels and accuracy
   update in place; a "refining…" badge shows until done.
5. Store the deep-pass result in IndexedDB keyed by `gameId`.

### Variation tree (editor)

- Game = tree of nodes `{ fen, san, children[], parent }`; main line is
  `children[0]` chain.
- A legal drag that differs from the existing child creates a new child
  (variation), rendered nested in the move list.
- Selecting a node in a variation sends its FEN to the live engine
  (multiPv 3, deepening until the node changes).
- Variations can be deleted; they live in memory only.

## Error handling

| Case                        | Behavior                                                  |
| --------------------------- | --------------------------------------------------------- |
| Player 404                  | Home page: "No Chess.com player '<name>'"                 |
| Empty archive list          | Empty state on game list                                  |
| 429 after retry             | "Chess.com busy, try again" + retry button                |
| Network error               | Retry button; cached reviews still open                   |
| Variant games               | Filtered; "N variant games hidden"                        |
| Engine fails to load        | Game viewable without analysis + banner                   |
| No cross-origin isolation   | Single-threaded Stockfish                                 |
| PGN parse error             | Game marked "can't review"; page does not crash           |

## Testing

- **Vitest (unit)**: `winPercent`, `moveAccuracy`, `classify` thresholds,
  PGN → node tree, variation tree add/delete, Chess.com client against saved
  JSON fixtures (200, 404, 429, variant filtering).
- **Vitest (integration)**: real Stockfish in Node on fixed positions
  (mate-in-1 found; hanging-queen move classified as blunder).
- **Playwright (E2E smoke)**: mocked API; enter username → open game → labels
  appear → drag a move → variation appears in move list.
- **Manual**: review a few real games and compare blunders with Chess.com's
  own review.
