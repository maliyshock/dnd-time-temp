import { test, expect } from "@playwright/test";
import { freeze, settle } from "./freeze";

// Baseline regression for the migrated first screen (docs/ui-migration.md).
// Run `yarn test:visual:update` once to record the golden PNGs, commit them,
// then `yarn test:visual` fails on any later visual drift (e.g. the F1 cleanup).

test("first screen — full baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  await page.getByTestId("clock-block").waitFor();
  await settle(page);
  await expect(page).toHaveScreenshot("first-screen.png");
});

test("clock block — component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const clock = page.getByTestId("clock-block");
  await clock.waitFor();
  await settle(page);
  await expect(clock).toHaveScreenshot("clock-block.png");
});

// Component clip so neighbouring (not-yet-migrated) layers stay out of frame.
test("header — component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const header = page.getByTestId("app-header");
  await header.waitFor();
  await settle(page);
  await expect(header).toHaveScreenshot("header.png");
});
