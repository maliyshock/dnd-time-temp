// Game clock (spec §4.1.5). Game time is derived from each world's anchor
// (timeEngine.secOf), so the ticker only re-publishes "now" at a coarse cadence
// rather than accumulating time itself. A single 1 s interval mirrors the
// reference's setInterval(TICK) and replaces the old per-frame rAF loop that
// forced full-screen sky repaints ~60×/sec. Speed control (future
// fast-forward/slow-motion, reference timeSlice.speed) belongs in the
// anchor derivation, not here — at speed 1 this is a plain wall-clock tick.

import { createSignal } from "solid-js";

const TICK_MS = 1000;

export interface Ticker {
  nowMs: () => number;
  dispose(): void;
}

export function createTicker(): Ticker {
  const [nowMs, setNowMs] = createSignal(Date.now());
  const tick = (): void => {
    setNowMs(Date.now());
  };

  const interval = setInterval(tick, TICK_MS);

  // Background tabs throttle or pause timers. Game time stays correct because it
  // is anchor-derived, but the published "now" can be stale on return, so
  // refresh it the moment the tab becomes visible again.
  const onVisibility = (): void => {
    if (typeof document === "undefined" || !document.hidden) tick();
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
  }

  return {
    nowMs,
    dispose() {
      clearInterval(interval);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    },
  };
}
