import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { failChessCom, mockChessCom } from "./fixtures";

const GAME = "/u/hikaru/game/1003?m=2026-11";
const move = (page: Page, ply: number) => page.locator(`[data-testid="move"][data-ply="${ply}"]`);

async function reviewOnce(page: Page) {
  await mockChessCom(page);
  await page.goto(GAME);
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
}

test("a reviewed game opens again while offline", async ({ page }) => {
  await reviewOnce(page);
  await failChessCom(page);
  await page.reload();
  await expect(move(page, 6)).toHaveAttribute("data-label", "blunder", { timeout: 10_000 });
});

test("a cached review shows even when the engine fails to load", async ({ page }) => {
  await reviewOnce(page);
  await page.route("**/engine/**", (route) => route.abort());
  await page.reload();
  await expect(page.getByText("Engine failed to load")).toBeVisible({ timeout: 30_000 });
  await expect(move(page, 6)).toHaveAttribute("data-label", "blunder");
});

test("a network error offers a working retry", async ({ page }) => {
  await mockChessCom(page);
  await failChessCom(page);
  await page.goto(GAME);
  await expect(page.getByText("Could not reach Chess.com")).toBeVisible();
  await page.unroute("https://api.chess.com/pub/player/**");
  await mockChessCom(page);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(move(page, 7)).toContainText("Qxf7#");
});

test("clicking the graph of a game with no moves does not crash", async ({ page }) => {
  await mockChessCom(page, {
    months: {
      "2026/11": JSON.stringify({
        games: [
          {
            url: "https://www.chess.com/game/live/3000",
            pgn: '[White "hikaru"]\n[Black "friend"]\n[Result "1-0"]\n\n1-0',
            time_control: "600",
            time_class: "rapid",
            end_time: 1794000000,
            rules: "chess",
            white: { username: "hikaru", rating: 1500, result: "win" },
            black: { username: "friend", rating: 1480, result: "abandoned" },
          },
        ],
      }),
    },
  });
  await page.goto("/u/hikaru/game/3000?m=2026-11");
  const graph = page.getByTestId("eval-graph");
  await graph.scrollIntoViewIfNeeded();
  const box = (await graph.boundingBox())!;
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
  await expect(page.locator(".cg-wrap")).toBeVisible();
  await expect(page.getByRole("region", { name: "Players" })).toContainText("abandonment");
});
