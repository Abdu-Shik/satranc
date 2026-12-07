const KEY = "satranc:recent";
const MAX = 5;

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Usernames recently opened, newest first. */
export function getRecent(storage: Storage | null = store()): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function addRecent(username: string, storage: Storage | null = store()): void {
  const next = [username, ...getRecent(storage).filter((u) => u !== username)].slice(0, MAX);
  try {
    storage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode or full storage: recents are a convenience only
  }
}
