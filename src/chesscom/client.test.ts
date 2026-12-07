import { describe, expect, test, vi } from "vitest";
import archives from "./fixtures/archives.json";
import month from "./fixtures/month.json";
import monthOld from "./fixtures/month-old.json";
import { createClient, normalizeUsername, PlayerNotFoundError, RateLimitedError } from "./client";

const BASE = "https://api.chess.com/pub/player/hikaru/games";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Fake fetch: routes by URL, records requests and the max number in flight. */
function fakeFetch(routes: Record<string, () => Response>) {
  const calls: string[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight--;
    const route = routes[url];
    return route ? route() : json({ message: "not found" }, 404);
  });
  return { fn: fn as unknown as typeof fetch, calls, maxInFlight: () => maxInFlight };
}

const noSleep = vi.fn(async (_ms: number) => {});

describe("normalizeUsername", () => {
  test("trims and lowercases", () => {
    expect(normalizeUsername("  Hikaru ")).toBe("hikaru");
  });
});

describe("getArchives", () => {
  test("requests the lowercased archive list and returns newest first", async () => {
    const f = fakeFetch({ [`${BASE}/archives`]: () => json(archives) });
    const client = createClient(f.fn, noSleep);
    const result = await client.getArchives("  Hikaru ");
    expect(f.calls).toEqual([`${BASE}/archives`]);
    expect(result).toEqual([`${BASE}/2026/11`, `${BASE}/2026/10`]);
  });

  test("404 rejects with PlayerNotFoundError", async () => {
    const f = fakeFetch({});
    await expect(createClient(f.fn, noSleep).getArchives("nobody")).rejects.toBeInstanceOf(
      PlayerNotFoundError,
    );
  });

  test("429 is retried once after 2 s", async () => {
    let n = 0;
    const f = fakeFetch({
      [`${BASE}/archives`]: () => (n++ === 0 ? json({}, 429) : json(archives)),
    });
    const sleep = vi.fn(async (_ms: number) => {});
    const result = await createClient(f.fn, sleep).getArchives("hikaru");
    expect(result).toHaveLength(2);
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  test("429 twice rejects with RateLimitedError", async () => {
    const f = fakeFetch({ [`${BASE}/archives`]: () => json({}, 429) });
    await expect(createClient(f.fn, noSleep).getArchives("hikaru")).rejects.toBeInstanceOf(
      RateLimitedError,
    );
  });
});

describe("getMonthGames", () => {
  test("keeps standard chess games, newest first, and counts hidden variants", async () => {
    const f = fakeFetch({ [`${BASE}/2026/11`]: () => json(month) });
    const { games, hiddenVariants } = await createClient(f.fn, noSleep).getMonthGames(
      `${BASE}/2026/11`,
    );
    expect(hiddenVariants).toBe(1);
    expect(games.map((g) => g.id)).toEqual(["1003", "1001"]);
    expect(games[0]).toMatchObject({
      url: "https://www.chess.com/game/live/1003",
      timeClass: "rapid",
      timeControl: "600",
      endTime: 1794000000 * 1000,
      month: "2026-11",
      white: { username: "hikaru", rating: 1500, result: "win" },
      black: { username: "friend", rating: 1480, result: "checkmated" },
    });
    expect(games[0].pgn).toContain("Qxf7#");
  });

  test("never has two requests in flight", async () => {
    const f = fakeFetch({
      [`${BASE}/2026/11`]: () => json(month),
      [`${BASE}/2026/10`]: () => json(monthOld),
    });
    const client = createClient(f.fn, noSleep);
    await Promise.all([
      client.getMonthGames(`${BASE}/2026/11`),
      client.getMonthGames(`${BASE}/2026/10`),
    ]);
    expect(f.calls).toHaveLength(2);
    expect(f.maxInFlight()).toBe(1);
  });
});

describe("findGame", () => {
  const routes = {
    [`${BASE}/archives`]: () => json(archives),
    [`${BASE}/2026/11`]: () => json(month),
    [`${BASE}/2026/10`]: () => json(monthOld),
  };

  test("with a month hint fetches only that month", async () => {
    const f = fakeFetch(routes);
    const game = await createClient(f.fn, noSleep).findGame("Hikaru", "1003", "2026-11");
    expect(game?.id).toBe("1003");
    expect(f.calls).toEqual([`${BASE}/2026/11`]);
  });

  test("without a hint scans archives newest first and stops at the first hit", async () => {
    const f = fakeFetch(routes);
    const game = await createClient(f.fn, noSleep).findGame("hikaru", "1003");
    expect(game?.id).toBe("1003");
    expect(f.calls).toEqual([`${BASE}/archives`, `${BASE}/2026/11`]);
  });

  test("falls back to scanning when the hinted month lacks the game", async () => {
    const f = fakeFetch(routes);
    const game = await createClient(f.fn, noSleep).findGame("hikaru", "900", "2026-11");
    expect(game?.id).toBe("900");
  });

  test("a hinted month with no archive falls back to scanning", async () => {
    const f = fakeFetch(routes);
    const game = await createClient(f.fn, noSleep).findGame("hikaru", "1003", "2019-01");
    expect(game?.id).toBe("1003");
  });

  test("unknown id returns null", async () => {
    const f = fakeFetch(routes);
    expect(await createClient(f.fn, noSleep).findGame("hikaru", "42")).toBeNull();
  });
});

describe("month cache", () => {
  test("a month fetched in the last 5 minutes is served from memory", async () => {
    const f = fakeFetch({ [`${BASE}/2026/11`]: () => json(month) });
    let now = 0;
    const client = createClient(f.fn, noSleep, () => now);
    await client.getMonthGames(`${BASE}/2026/11`);
    now = 4 * 60_000;
    await client.getMonthGames(`${BASE}/2026/11`);
    expect(f.calls).toHaveLength(1);
    now = 6 * 60_000;
    await client.getMonthGames(`${BASE}/2026/11`);
    expect(f.calls).toHaveLength(2);
  });
});
