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
