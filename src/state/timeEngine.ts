// Anchor-based time engine (spec §4.1). A running world stores game seconds
// (`sec`) plus the wall-clock instant (`anchorMs`) they were anchored at;
// current game time is derived, so background tabs and reload catch-up
// (§4.1.5) are automatic. All functions are pure — they never mutate `w`.

import type { World } from "./types";

/** Current game seconds of a world at wall-clock `nowMs`. Never below 0. */
export function secOf(w: Pick<World, "sec" | "running" | "anchorMs">, nowMs: number): number {
  return w.running && w.anchorMs != null
    ? Math.max(0, w.sec + (nowMs - w.anchorMs) / 1000)
    : w.sec;
}

/** Start the clock: anchor at `nowMs`. No-op if already running (§4.1.3). */
export function played(w: World, nowMs: number): World {
  if (w.running && w.anchorMs != null) return w;
  return { ...w, running: true, anchorMs: nowMs };
}

/** Stop the clock: fold elapsed time into `sec`, clear the anchor (§4.1.3). */
export function paused(w: World, nowMs: number): World {
  return { ...w, sec: secOf(w, nowMs), running: false, anchorMs: null };
}

/**
 * Step time by `deltaSec` (перемотка, §4.1.6): works running or paused,
 * clamps at 0. A running world re-anchors at `nowMs` so the flow continues
 * seamlessly from the stepped time.
 */
export function stepped(w: World, deltaSec: number, nowMs: number): World {
  const sec = Math.max(0, secOf(w, nowMs) + deltaSec);
  return { ...w, sec, anchorMs: w.running ? nowMs : null };
}

/** Jump to an absolute game time (date/time picker). Clamps at 0; re-anchors if running. */
export function atTime(w: World, sec: number, nowMs: number): World {
  return { ...w, sec: Math.max(0, sec), anchorMs: w.running ? nowMs : null };
}
