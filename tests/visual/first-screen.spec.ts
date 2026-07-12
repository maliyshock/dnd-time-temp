import { test, expect } from "@playwright/test";
import { freeze, freezeNight, settle } from "./freeze";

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

// Sky band (B1): day-cycle gradient + layers. Day frame from the demo seed.
test("sky — day component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const sky = page.getByTestId("sky");

  await sky.waitFor();
  await settle(page);
  await expect(sky).toHaveScreenshot("sky.png");
});

// Night frame: a paused world seeded at 02:00 (see freezeNight).
test("sky — night component baseline", async ({ page }) => {
  await freezeNight(page);
  await page.goto("/");
  const sky = page.getByTestId("sky");

  await sky.waitFor();
  await settle(page);
  await expect(sky).toHaveScreenshot("sky-night.png");
});

// Star field (B2): clipped to the field element, night frame so stars show.
test("star field — night component baseline", async ({ page }) => {
  await freezeNight(page);
  await page.goto("/");
  const starField = page.getByTestId("star-field");

  await starField.waitFor();
  await settle(page);
  await expect(starField).toHaveScreenshot("star-field.png");
});

// Planet (C1): atmosphere + ground texture + play button. Paused demo seed, so
// the spin animation is frozen and the frame is deterministic.
test("planet — component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const planet = page.getByTestId("planet");

  await planet.waitFor();
  await settle(page);
  await expect(planet).toHaveScreenshot("planet.png");
});

// Aura + clouds (C2): orbiting clouds and sky-coloured aura wrapping the planet.
// Clip includes the planet — the layers interleave by z-index.
test("aura-clouds — component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const auraClouds = page.getByTestId("aura-clouds");

  await auraClouds.waitFor();
  await settle(page);
  await expect(auraClouds).toHaveScreenshot("aura-clouds.png");
});

// Sun (D1): disk, glow and crown on the day arc. Clipped to the sun body; the
// daytime demo seed (11:42) keeps the disk position deterministic.
test("sun — component baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const sun = page.getByTestId("sun-layer");

  await sun.waitFor();
  await settle(page);
  await expect(sun).toHaveScreenshot("sun.png");
});

// Timeline shell (E1a): panel, frosted backdrop, tab-chrome toolbar and footer.
// Below the fold — scroll it into view before clipping. Re-recorded across E1b/E1c.
test("timeline — panel shell baseline", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  const timeline = page.getByTestId("timeline");

  await timeline.waitFor();
  // Fresh storage shows the cookie banner, then a dismiss toast — both overlap
  // the footer. Dismiss the banner and wait for the toast to auto-clear.
  await page.getByRole("button", { name: "Cast it out" }).click();
  await page.getByText("shadow realm").waitFor({ state: "detached" });
  await timeline.scrollIntoViewIfNeeded();
  await settle(page);
  await expect(timeline).toHaveScreenshot("timeline.png");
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
