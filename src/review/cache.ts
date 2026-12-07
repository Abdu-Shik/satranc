import { openDB } from "idb";
import type { IDBPDatabase } from "idb";
import type { PositionEval } from "../analysis/types";

const DB_NAME = "satranc";
const STORE = "reviews";
/** Bump when the stored eval format or depths change. */
const CACHE_VERSION = 1;

interface CachedReview {
  version: number;
  evals: PositionEval[];
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, 1, {
    upgrade(database) {
      database.createObjectStore(STORE);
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
