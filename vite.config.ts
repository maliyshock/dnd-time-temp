import { defineConfig, type UserConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [solid()],
  // `test` is consumed by vitest. Pure-logic tests only (no DOM); this also
  // prevents vite-plugin-solid from defaulting vitest to the (uninstalled)
  // jsdom environment. Typed via cast because vitest ships its own nested
  // vite whose types clash with the project's vite.
  // `*.test.ts` only — Playwright visual specs are `*.spec.ts` and run via
  // `yarn test:visual`, not vitest.
  test: { environment: "node", include: ["**/*.test.ts"] },
} as UserConfig);
