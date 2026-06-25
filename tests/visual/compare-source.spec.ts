import { test } from "@playwright/test";
import { freeze, settle } from "./freeze";
import { mkdirSync } from "node:fs";

// Cross-app capture for DoD #1 ("визуально совпадает с time-tracker"). This does
// NOT assert pixel equality — the two codebases differ in fonts/data/rng, so a
// hard diff would be flaky. It drops both PNGs side by side in
// test-results/compare/ for an eyeball check (and a future pixelmatch step).
//
// Run the React source first, e.g.:
//   (cd ../time-tracker && npx vite --port 5174)
//   SOURCE_URL=http://localhost:5174 yarn test:visual compare-source

const OUT = "test-results/compare";
const SOURCE_URL = process.env.SOURCE_URL;

test("capture target — Solid first screen", async ({ page }) => {
  await freeze(page);
  await page.goto("/");
  await page.getByTestId("clock-block").waitFor();
  await settle(page);
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/target-solid.png` });
});

test("capture source — time-tracker (React) first screen", async ({ page }) => {
  test.skip(!SOURCE_URL, "set SOURCE_URL to a running time-tracker to capture the reference");
  await freeze(page);
  await page.goto(SOURCE_URL!);
  await settle(page);
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/source-react.png` });
});
