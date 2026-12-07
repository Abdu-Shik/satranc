import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mockChessCom } from "./fixtures";

// Fixture game 1003: 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7#
const GAME = "/u/hikaru/game/1003";

const move = (page: Page, ply: number) => page.locator(`[data-testid="move"][data-ply="${ply}"]`);

test("steps through the game with the keyboard and flips the board", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await expect(page.locator(".cg-wrap")).toBeVisible();
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
  await expect(move(page, 7)).toHaveAttribute("aria-current", "true");
  await expect(move(page, 7)).toContainText("Qxf7#");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(move(page, 7)).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(move(page, 6)).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".cg-wrap.orientation-white")).toHaveCount(1);
  await page.keyboard.press("f");
  await expect(page.locator(".cg-wrap.orientation-black")).toHaveCount(1);
});

test("labels the blunder and finishes refining", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await expect(move(page, 6)).toHaveAttribute("data-label", "blunder", { timeout: 60_000 });
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
  await expect(page.getByText("refining…")).toHaveCount(0);
  await move(page, 6).click();
  await expect(page.getByTestId("better-move")).toContainText("Better was");
});

test("opens a shared link without the month hint", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(GAME);
  await expect(move(page, 7)).toContainText("Qxf7#");
});

test("a game with a broken PGN shows can't review", async ({ page }) => {
  await mockChessCom(page, {
    months: {
      "2026/11": JSON.stringify({
        games: [
          {
            url: "https://www.chess.com/game/live/2000",
            pgn: "1. e4 e9 *",
            time_control: "600",
            time_class: "rapid",
            end_time: 1794000000,
            rules: "chess",
            white: { username: "hikaru", rating: 1500, result: "win" },
            black: { username: "friend", rating: 1480, result: "resigned" },
          },
        ],
      }),
    },
  });
  await page.goto("/u/hikaru/game/2000?m=2026-11");
  await expect(page.getByText("can't review")).toBeVisible();
});

test("summary counts labels and the eval graph jumps to a move", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("count-black-blunder")).toHaveText("1");
  await expect(page.getByTestId("accuracy-white")).toHaveText(/^\d+(\.\d)?%$/);
  const graph = page.getByTestId("eval-graph");
  await graph.scrollIntoViewIfNeeded();
  const box = (await graph.boundingBox())!;
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
  await expect(move(page, 7)).toHaveAttribute("aria-current", "true");
  await page.mouse.click(box.x + 2, box.y + box.height / 2);
  await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
});
