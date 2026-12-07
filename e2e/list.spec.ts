import { expect, test } from "@playwright/test";
import { mockChessCom } from "./fixtures";

test("lists a player's games from the username form", async ({ page }) => {
  await mockChessCom(page);
  await page.goto("/");
  await page.getByLabel("Chess.com username").fill("  Hikaru ");
  await page.getByRole("button", { name: "Show games" }).click();
  await expect(page).toHaveURL(/\/u\/hikaru$/);
  await expect(page.getByTestId("game-row")).toHaveCount(2);
  await expect(page.getByText("1 variant games hidden")).toBeVisible();
});

test("loads an older month on demand", async ({ page }) => {
  await mockChessCom(page);
  await page.goto("/u/hikaru");
  await expect(page.getByTestId("game-row")).toHaveCount(2);
  await page.getByRole("button", { name: "Load older month" }).click();
  await expect(page.getByTestId("game-row")).toHaveCount(3);
});

test("unknown player returns to the form with an error", async ({ page }) => {
  await mockChessCom(page);
  await page.goto("/");
  await page.getByLabel("Chess.com username").fill("nobody");
  await page.getByRole("button", { name: "Show games" }).click();
  await expect(page.getByText("No Chess.com player 'nobody'")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("rate limiting shows a retry button", async ({ page }) => {
  await mockChessCom(page, { archivesRateLimited: true });
  await page.goto("/u/hikaru");
  await expect(page.getByText("Chess.com busy, try again")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});
