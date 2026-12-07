import { expect, test } from "@playwright/test";

test("the tab icon is the satranc rook, with PNG and ICO versions", async ({ page, request }) => {
  await page.goto("/");
  const svg = await request.get("/favicon.svg");
  expect(await svg.text()).toContain("#3ddc97");
  for (const [rel, href] of [
    ["icon", "/favicon.ico"],
    ["apple-touch-icon", "/apple-touch-icon.png"],
  ]) {
    await expect(page.locator(`link[rel="${rel}"][href="${href}"]`)).toHaveCount(1);
    const res = await request.get(href);
    expect(res.status()).toBe(200);
  }
  for (const href of ["/icon-192.png", "/icon-512.png"]) {
    expect((await request.get(href)).headers()["content-type"]).toBe("image/png");
  }
});
