import { test } from "@playwright/test";
import { freeze, settle } from "./freeze";
import { mkdirSync, writeFileSync } from "node:fs";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

// Cross-app capture for DoD #1 ("визуально совпадает с time-tracker"). This does
// NOT assert pixel equality — the two codebases differ in fonts/data/rng, so a
// hard diff would be flaky. It drops both PNGs side by side in
// test-results/compare/ for an eyeball check (and the numeric compare below).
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

// Numeric compare of the C2 region (aura+clouds ↔ time-tracker `.world`), clipped
// to the component on both apps. Diagnostic, never a gate: clouds use a different
// RNG per app so their positions can't pixel-match — the score reflects the
// deterministic parts (planet, aura, orbit geometry, layout). Writes the two
// captures plus a highlighted diff to test-results/compare/ and logs % similar.
test("compare C2 region — aura-clouds vs time-tracker world", async ({ browser }) => {
  test.skip(!SOURCE_URL, "set SOURCE_URL to a running time-tracker to compare");
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });

  const target = await ctx.newPage();
  await freeze(target);
  await target.goto("/");
  await target.getByTestId("aura-clouds").waitFor();
  await settle(target);
  // Drop the floating cookie banner so it doesn't bleed into the component clip.
  await target.evaluate(() => {
    document.querySelectorAll("body *").forEach((el) => {
      const s = getComputedStyle(el);
      if (s.position === "fixed" && parseInt(s.zIndex || "0", 10) >= 900) el.remove();
    });
  });
  const targetPng = await target.getByTestId("aura-clouds").screenshot();

  const source = await ctx.newPage();
  await freeze(source);
  await source.goto(SOURCE_URL!);
  await source.waitForSelector(".world");
  await source.waitForTimeout(2500); // aura + clouds are lazy-loaded
  await settle(source);
  await source.evaluate(() => {
    document.querySelectorAll(".cookie-consent, .sepia-overlay").forEach((el) => el.remove());
  });
  const sourcePng = await source.locator(".world").first().screenshot();

  await ctx.close();

  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/c2-target-solid.png`, targetPng);
  writeFileSync(`${OUT}/c2-source-react.png`, sourcePng);

  const a = PNG.sync.read(targetPng);
  const b = PNG.sync.read(sourcePng);
  if (a.width !== b.width || a.height !== b.height) {
    console.log(`[compare C2] sizes differ (${a.width}x${a.height} vs ${b.width}x${b.height}) — skipping numeric, see captures`);
    return;
  }
  const { width, height } = a;
  const diff = new PNG({ width, height });
  const mismatched = pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.15 });
  writeFileSync(`${OUT}/c2-diff.png`, PNG.sync.write(diff));
  const pctSimilar = (100 - (mismatched / (width * height)) * 100).toFixed(1);
  console.log(`[compare C2] ${width}x${height}  ~${pctSimilar}% similar (clouds differ by RNG; planet/aura/layout should match)`);
});
