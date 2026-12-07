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
  // the verdict box under the board can move the graph: measure again
  await graph.scrollIntoViewIfNeeded();
  const box2 = (await graph.boundingBox())!;
  await page.mouse.click(box2.x + 2, box2.y + box2.height / 2);
  await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
});

/** Drags a piece on the chessground board (white at the bottom). */
async function drag(page: Page, from: string, to: string) {
  const box = (await page.locator("cg-board").boundingBox())!;
  const size = box.width / 8;
  const center = (sq: string) => ({
    x: box.x + (sq.charCodeAt(0) - 97 + 0.5) * size,
    y: box.y + (8 - Number(sq[1]) + 0.5) * size,
  });
  const a = center(from);
  const b = center(to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.mouse.up();
}

test("trying a move creates a variation with live analysis", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await move(page, 5).click();
  await drag(page, "g7", "g6");

  const variation = page.getByTestId("variation");
  await expect(variation).toHaveCount(1);
  await expect(variation).toContainText("3... g6");
  await expect(variation.getByTestId("var-move")).toHaveAttribute("aria-current", "true");

  const lines = page.getByTestId("live-line");
  await expect(lines).toHaveCount(3, { timeout: 30_000 });
  await expect(lines.first()).toContainText(/[+-]\d+\.\d|[+-]M|0\.0/);

  // continue the variation, then go back to the game
  await drag(page, "h5", "e5");
  await expect(variation.getByTestId("var-move")).toHaveCount(2);
  await move(page, 4).click();
  await expect(move(page, 4)).toHaveAttribute("aria-current", "true");

  await page.getByRole("button", { name: "Delete variation" }).click();
  await expect(page.getByTestId("variation")).toHaveCount(0);
});

test("deleting the variation you are on returns to the game", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await move(page, 5).click();
  await drag(page, "g7", "g6");
  await page.getByRole("button", { name: "Delete variation" }).click();
  await expect(move(page, 5)).toHaveAttribute("aria-current", "true");
});

test("on-screen buttons step through the game and the verdict explains each move", async ({
  page,
}) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
  const next = page.getByRole("button", { name: "Next move" });
  for (let i = 0; i < 7; i++) await next.click();
  await expect(move(page, 7)).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("better-move")).toContainText("4. Qxf7# is the best move");
  await page.getByRole("button", { name: "Previous move" }).click();
  await expect(page.getByTestId("better-move")).toContainText("3... Nf6 is a blunder");
  await page.getByRole("button", { name: "First move" }).click();
  await expect(page.getByTestId("better-move")).toHaveCount(0);
  await page.getByRole("button", { name: "Last move" }).click();
  await expect(move(page, 7)).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "Flip board" }).click();
  await expect(page.locator(".cg-wrap.orientation-black")).toHaveCount(1);
});

test("a tried move gets a label, the board shows you are exploring, and Back to game returns", async ({
  page,
}) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
  await move(page, 5).click();
  await expect(page.getByTestId("exploring")).toHaveCount(0);
  await drag(page, "g7", "g6");
  const tried = page.getByTestId("var-move").first();
  await expect(tried).toHaveAttribute("data-label", /best|good|inaccuracy|mistake|blunder/, {
    timeout: 20_000,
  });
  await expect(page.locator("[data-exploring]")).toHaveCount(1);
  await expect(page.getByTestId("better-move")).toContainText("3... g6 is");
  await page.getByRole("button", { name: "Back to game" }).click();
  await expect(move(page, 5)).toHaveAttribute("aria-current", "true");
  await expect(page.locator("[data-exploring]")).toHaveCount(0);
});

test("engine lines sit above the move list", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  const lines = (await page.getByText("Stockfish", { exact: true }).boundingBox())!;
  const list = (await page.getByTestId("move-list").boundingBox())!;
  expect(lines.y).toBeLessThan(list.y);
});

test("a drag still lands on the right square after the board moves down the page", async ({
  page,
}) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  await move(page, 5).click();
  await drag(page, "g7", "g6");
  await expect(page.getByTestId("var-move")).toHaveCount(1);
  // something appears above the board between two drags, e.g. an error banner
  await page.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "60px";
    document.querySelector("main")!.prepend(spacer);
  });
  await drag(page, "h5", "e5");
  await expect(page.getByTestId("var-move")).toHaveCount(2);
});

test("the board uses the design's square colours", async ({ page }) => {
  await mockChessCom(page);
  await page.goto(`${GAME}?m=2026-11`);
  const style = await page.locator("cg-board").evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.backgroundColor, image: s.backgroundImage };
  });
  expect(style.color).toBe("rgb(236, 218, 185)");
  expect(style.image).toContain("rgb(181, 136, 99)");
});
