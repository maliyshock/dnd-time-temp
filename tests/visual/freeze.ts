import type { Page } from "@playwright/test";

// Determinism helpers for visual snapshots. The first screen has three sources
// of non-determinism — game time, the random star seed, and ambient animation.
// `freeze` pins the first two before any app code runs; `settle` kills motion
// and waits for fonts just before the snapshot. reducedMotion (set in the
// Playwright config) freezes the ticker's ambient clock on top of this.

export async function freeze(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // 1. Clean storage → the store falls back to the fixed demo seed
    //    (Tumblewick, paused at 14 Jan 1245 11:42:07 — see persistence.ts).
    //    Because the world is paused, derived game time is constant.
    try {
      localStorage.clear();
    } catch {
      /* private mode / locked-down context — store uses in-memory fallback */
    }

    // 2. Pin Math.random → StarField seeds with Math.floor(random()*0x7fffffff),
    //    so the whole sky renders identically every run (no masking needed).
    Math.random = () => 0.42;

    // 3. Pin the wall clock. Game time is already frozen (paused world), but a
    //    fixed Date.now() also stabilises any now()-derived ids and the
    //    ambient-animation baseline.
    const FIXED = Date.parse("2026-06-25T12:00:00Z");
    Date.now = () => FIXED;
  });
}

// Hard-stop every animation/transition and wait for web fonts. Call after
// navigation and after the target element is attached, just before snapshotting.
export async function settle(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        caret-color: transparent !important;
      }
    `,
  });
  await page.evaluate(() => document.fonts.ready);
}
