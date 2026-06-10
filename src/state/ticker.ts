// Frame ticker (spec §4.1.5). `nowMs` is a wall-clock signal updated every
// animation frame while the tab is visible, and by a Web Worker interval
// while it is hidden (rAF is throttled/frozen in background tabs, but game
// time must keep flowing). `animSec` is the ambient-animation clock (clouds,
// bobbing): it advances by min(realDt, 0.1) ONLY while the active world is
// running, so ambient motion freezes on pause (§4.4) and never jumps after a
// long background stretch.

import { createSignal } from "solid-js";

export interface Ticker {
  nowMs: () => number;
  animSec: () => number;
  dispose(): void;
}

export function createTicker(isRunning: () => boolean): Ticker {
  const [nowMs, setNowMs] = createSignal(Date.now());
  const [animSec, setAnimSec] = createSignal(0);

  let lastMs = Date.now();
  let rafId: number | null = null;
  let worker: Worker | null = null;
  let disposed = false;

  // Ambient loops stop under prefers-reduced-motion (design-spec §9); game
  // time and state changes are unaffected.
  const reducedMotion =
    typeof matchMedia !== "undefined"
      ? matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const tick = (): void => {
    const t = Date.now();
    const realDt = Math.max(0, (t - lastMs) / 1000);
    lastMs = t;
    setNowMs(t);
    if (isRunning() && !reducedMotion?.matches) {
      setAnimSec((s) => s + Math.min(realDt, 0.1));
    }
  };

  if (typeof requestAnimationFrame !== "undefined") {
    const loop = (): void => {
      if (disposed) return;
      tick();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  if (typeof Worker !== "undefined") {
    try {
      worker = new Worker(new URL("../workers/tick.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = () => {
        // rAF covers the visible tab; the worker keeps time flowing when hidden.
        if (typeof document === "undefined" || document.hidden) tick();
      };
    } catch {
      worker = null; // worker construction can fail (e.g. odd CSP); rAF still works
    }
  }

  return {
    nowMs,
    animSec,
    dispose() {
      disposed = true;
      if (rafId != null && typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(rafId);
      if (worker != null) {
        worker.terminate();
        worker = null;
      }
    },
  };
}
