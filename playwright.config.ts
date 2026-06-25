import { defineConfig, devices } from "@playwright/test";

// Visual-regression config for the UI migration (docs/ui-migration.md).
// Baselines live next to the specs; the Solid dev server is started for us.
// The React source app (time-tracker) is captured only when SOURCE_URL is set
// — see tests/visual/compare-source.spec.ts.
export default defineConfig({
  testDir: "./tests/visual",
  snapshotDir: "./tests/visual/__screenshots__",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "list" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173",
    // Stops the ticker's ambient loop (timeEngine/ticker reducedMotion guard)
    // and any CSS-animation that respects prefers-reduced-motion.
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  },
  // Cross-engine sub-pixel noise is unavoidable; allow a tiny ratio so a real
  // visual change still fails loudly but font-hinting jitter does not.
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx vite --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
