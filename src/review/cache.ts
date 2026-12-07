import { openDB } from "idb";
import type { IDBPDatabase } from "idb";
import type { PositionEval } from "../analysis/types";
import type { GameSummary } from "../chesscom/types";

const DB_NAME = "satranc";
const STORE = "reviews";
const GAMES = "games";
/** Bump when the stored eval format or depths change. */
const CACHE_VERSION = 1;

interface CachedReview {
  version: number;
  evals: PositionEval[];
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, 2, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
      if (!database.objectStoreNames.contains(GAMES)) database.createObjectStore(GAMES);
    },
  });
  return dbPromise;
}

/** Cached deep-pass evals for a game, or null. Storage failures count as a miss. */
export async function getCachedEvals(gameId: string): Promise<PositionEval[] | null> {
  try {
    const entry = (await (await db()).get(STORE, gameId)) as CachedReview | undefined;
    return entry?.version === CACHE_VERSION ? entry.evals : null;
  } catch {
    return null;
  }
}

export async function putCachedEvals(gameId: string, evals: PositionEval[]): Promise<void> {
  try {
    const entry: CachedReview = { version: CACHE_VERSION, evals };
    await (await db()).put(STORE, entry, gameId);
  } catch {
    // Private browsing or full storage: the review still works, it just is not cached.
  }
}

/** Games opened before, so their review page works offline. Storage failures count as a miss. */
export async function getCachedGame(gameId: string): Promise<GameSummary | null> {
  try {
    return ((await (await db()).get(GAMES, gameId)) as GameSummary | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function putCachedGame(game: GameSummary): Promise<void> {
  try {
    await (await db()).put(GAMES, game, game.id);
  } catch {
    // not cached; the game is fetched again next time
  }
}

/** Ids of games that have a finished review stored. */
export async function listReviewedIds(): Promise<Set<string>> {
  try {
    const keys = await (await db()).getAllKeys(STORE);
    return new Set(keys.map(String));
  } catch {
    return new Set();
  }
}
