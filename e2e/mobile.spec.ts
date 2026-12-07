import { expect, test } from "@playwright/test";
import { mockChessCom } from "./fixtures";

test.use({ viewport: { width: 390, height: 844 } });

test("on a phone the board is full width and comes first, then summary, moves, graph", async ({
  page,
}) => {
  await mockChessCom(page);
  await page.goto("/u/hikaru/game/1003?m=2026-11");
  await expect(page.locator("[data-review-pass]")).toHaveAttribute("data-review-pass", "done", {
    timeout: 60_000,
  });
  const board = (await page.locator("cg-board").boundingBox())!;
  expect(board.width).toBeGreaterThanOrEqual(360);

  const top = async (testId: string) => (await page.getByTestId(testId).boundingBox())!.y;
  const summary = await top("accuracy-white");
  const moves = await top("move-list");
  const graph = await top("eval-graph");
  expect(board.y).toBeLessThan(summary);
  expect(summary).toBeLessThan(moves);
  expect(moves).toBeLessThan(graph);
});

for (const width of [320, 390, 600]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockChessCom(page);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    await page.goto("/");
    expect(await overflow()).toBe(0);
    await page.goto("/u/hikaru");
    await expect(page.getByTestId("game-row").first()).toBeVisible();
    expect(await overflow()).toBe(0);
    await page.goto("/u/hikaru/game/1003?m=2026-11");
    await expect(page.locator(".cg-wrap")).toBeVisible();
    expect(await overflow()).toBe(0);
  });
}

test("the move buttons stay on screen while scrolling", async ({ page }) => {
  await mockChessCom(page);
  await page.goto("/u/hikaru/game/1003?m=2026-11");
  const nav = page.getByRole("navigation", { name: "Move navigation" });
  await page.mouse.wheel(0, 2000);
  const box = (await nav.boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.width).toBe(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  await expect(page.getByRole("button", { name: "Next move" })).toBeInViewport();
});
