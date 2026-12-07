import type { Page, Route } from "@playwright/test";
import { readFileSync } from "node:fs";

const fixture = (name: string) =>
  readFileSync(new URL(`../src/chesscom/fixtures/${name}`, import.meta.url), "utf8");

const BASE = "https://api.chess.com/pub/player";

export interface MockOptions {
  /** Answer the archive list with HTTP 429 every time. */
  archivesRateLimited?: boolean;
  /** Override the body served for a month, keyed "YYYY/MM". */
  months?: Record<string, string>;
}

function reply(route: Route, status: number, body: string) {
  return route.fulfill({
    status,
    body,
    contentType: "application/json",
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}

/** Routes the Chess.com API to the JSON fixtures. Only user "hikaru" exists. */
export async function mockChessCom(page: Page, opts: MockOptions = {}) {
  await page.route(`${BASE}/**`, (route) => {
    const url = route.request().url();
    if (url === `${BASE}/hikaru/games/archives`) {
      if (opts.archivesRateLimited) return reply(route, 429, "{}");
      return reply(route, 200, fixture("archives.json"));
    }
    const month = url.match(/\/hikaru\/games\/(\d{4}\/\d{2})$/)?.[1];
    if (month && opts.months?.[month]) return reply(route, 200, opts.months[month]);
    if (month === "2026/11") return reply(route, 200, fixture("month.json"));
    if (month === "2026/10") return reply(route, 200, fixture("month-old.json"));
    return reply(route, 404, JSON.stringify({ code: 0, message: "not found" }));
  });
}

/** Makes every Chess.com request fail as if offline. */
export async function failChessCom(page: Page) {
  await page.unroute(`${BASE}/**`);
  await page.route(`${BASE}/**`, (route) => route.abort("internetdisconnected"));
}
