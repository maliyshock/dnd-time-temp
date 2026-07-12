import type { Page } from "@playwright/test";

// Determinism helpers for visual snapshots: pin game time, the star seed and
// the wall clock, then kill motion and wait for fonts before snapshotting.

// Clean storage → fixed demo seed (Tumblewick, paused 14 Jan 1245 11:42:07).
export async function freeze(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
    } catch {
      /* private mode — store uses in-memory fallback */
    }

    Math.random = () => 0.42; // pins the StarField seed
    Date.now = () => Date.parse("2026-06-25T12:00:00Z");
  });
}

// Seed a paused world at 02:00 so the sky renders its night variant.
export async function freezeNight(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Math.random = () => 0.42;
    Date.now = () => Date.parse("2026-06-25T12:00:00Z");
    try {
      localStorage.setItem(
        "dnd-time:v1",
        JSON.stringify({
          v: 1,
          activeWorldId: "night",
          worlds: [
            { id: "night", name: "Night", sec: 7200, running: false, savedAtMs: 0, tracks: [], events: [] },
          ],
          settings: {},
          consent: "accepted",
        }),
      );
    } catch {
      /* private mode — store falls back to the daytime seed */
    }
  });
}

// Stop animations/transitions and wait for fonts, just before snapshotting.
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
