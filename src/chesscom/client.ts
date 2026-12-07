import type { ApiGame, GameSummary } from "./types";

const API = "https://api.chess.com/pub/player";
const RETRY_DELAY_MS = 2000;

export class PlayerNotFoundError extends Error {
  override name = "PlayerNotFoundError";
}

export class RateLimitedError extends Error {
  override name = "RateLimitedError";
}

export class ArchiveNotFoundError extends Error {
  override name = "ArchiveNotFoundError";
}

export function normalizeUsername(name: string): string {
  return name.trim().toLowerCase();
}

function monthOf(archiveUrl: string): string {
  const [year, month] = archiveUrl.split("/").slice(-2);
  return `${year}-${month}`;
}

function toSummary(game: ApiGame, month: string): GameSummary {
  return {
    id: game.url.split("/").pop() ?? game.url,
    url: game.url,
    pgn: game.pgn ?? "",
    timeClass: game.time_class,
    timeControl: game.time_control,
    endTime: game.end_time * 1000,
    white: { username: game.white.username, rating: game.white.rating, result: game.white.result },
    black: { username: game.black.username, rating: game.black.rating, result: game.black.result },
    month,
  };
}

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// window.fetch throws "Illegal invocation" when called detached from window, so wrap it.
const browserFetch: typeof fetch = (input, init) => fetch(input, init);

const MONTH_TTL_MS = 5 * 60_000;

export function createClient(
  fetchFn: typeof fetch = browserFetch,
  sleep = realSleep,
  now: () => number = Date.now,
) {
  // Opening a game from the list would otherwise download the same month again.
  const months = new Map<
    string,
    { at: number; value: { games: GameSummary[]; hiddenVariants: number } }
  >();
  // Chess.com tolerates serial requests but may refuse parallel ones: one in flight at a time.
  let queue: Promise<unknown> = Promise.resolve();

  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  }

  async function getJson<T>(url: string, notFound: () => Error): Promise<T> {
    return serial(async () => {
      for (let attempt = 0; ; attempt++) {
        const res = await fetchFn(url);
        if (res.status === 429) {
          if (attempt === 0) {
            await sleep(RETRY_DELAY_MS);
            continue;
          }
          throw new RateLimitedError("Chess.com busy, try again");
        }
        if (res.status === 404) throw notFound();
        if (!res.ok) throw new Error(`Chess.com request failed: HTTP ${res.status}`);
        return (await res.json()) as T;
      }
    });
  }

  async function getArchives(username: string): Promise<string[]> {
    const name = normalizeUsername(username);
    const body = await getJson<{ archives: string[] }>(
      `${API}/${encodeURIComponent(name)}/games/archives`,
      () => new PlayerNotFoundError(`No Chess.com player '${name}'`),
    );
    return [...body.archives].reverse();
  }

  async function getMonthGames(
    archiveUrl: string,
  ): Promise<{ games: GameSummary[]; hiddenVariants: number }> {
    const hit = months.get(archiveUrl);
    if (hit && now() - hit.at < MONTH_TTL_MS) return hit.value;
    const body = await getJson<{ games: ApiGame[] }>(
      archiveUrl,
      () => new ArchiveNotFoundError(`Archive not found: ${archiveUrl}`),
    );
    const month = monthOf(archiveUrl);
    const standard = body.games.filter((g) => g.rules === "chess");
    const value = {
      games: standard.map((g) => toSummary(g, month)).sort((a, b) => b.endTime - a.endTime),
      hiddenVariants: body.games.length - standard.length,
    };
    months.set(archiveUrl, { at: now(), value });
    return value;
  }

  async function findGame(
    username: string,
    gameId: string,
    monthHint?: string,
  ): Promise<GameSummary | null> {
    const name = normalizeUsername(username);
    const archiveUrl = (m: string) =>
      `${API}/${encodeURIComponent(name)}/games/${m.replace("-", "/")}`;
    let hinted: string | null = null;
    if (monthHint && /^\d{4}-\d{2}$/.test(monthHint)) {
      hinted = archiveUrl(monthHint);
      try {
        const { games } = await getMonthGames(hinted);
        const hit = games.find((g) => g.id === gameId);
        if (hit) return hit;
      } catch (err) {
        if (!(err instanceof ArchiveNotFoundError)) throw err;
      }
    }
    for (const url of await getArchives(name)) {
      if (url === hinted) continue;
      const { games } = await getMonthGames(url);
      const hit = games.find((g) => g.id === gameId);
      if (hit) return hit;
    }
    return null;
  }

  return { getArchives, getMonthGames, findGame };
}

export type ChessComClient = ReturnType<typeof createClient>;
