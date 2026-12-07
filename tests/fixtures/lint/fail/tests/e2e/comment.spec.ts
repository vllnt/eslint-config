import { expect, test } from "@playwright/test";

// The page loads very quickly.
test("loads", async ({ page }) => {
  await page.goto("/");
  expect(await page.title()).toContain("vllnt");
});
