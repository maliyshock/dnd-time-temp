// Anchor-based time engine (spec §4.1). A running world stores game seconds
// (`sec`) plus the wall-clock instant (`anchorMs`) they were anchored at;
// current game time is derived, so background tabs and reload catch-up
// (§4.1.5) are automatic. All functions are pure — they never mutate `w`.

import type { World } from "./types";

/** Current game seconds of a world at wall-clock `nowMs`. Never below 0. */
export function secOf(world: Pick<World, "sec" | "running" | "anchorMs">, nowMs: number): number {
  return world.running && world.anchorMs != null
    ? Math.max(0, world.sec + (nowMs - world.anchorMs) / 1000)
    : world.sec;
}

/** Start the clock: anchor at `nowMs`. No-op if already running */
export function played(world: World, nowMs: number): World {
  if (world.running && world.anchorMs != null) return world;
  return { ...world, running: true, anchorMs: nowMs };
}

/** Stop the clock: fold elapsed time into `sec`, clear the anchor. */
export function paused(world: World, nowMs: number): World {
  return { ...world, sec: secOf(world, nowMs), running: false, anchorMs: null };
}

/**
 * Step time by `deltaSec` (перемотка, §4.1.6): works running or paused,
 * clamps at 0. A running world re-anchors at `nowMs` so the flow continues
 * seamlessly from the stepped time.
 */
export function stepped(world: World, deltaSec: number, nowMs: number): World {
  const sec = Math.max(0, secOf(world, nowMs) + deltaSec);
  return { ...world, sec, anchorMs: world.running ? nowMs : null };
}

/** Jump to an absolute game time (date/time picker). Clamps at 0; re-anchors if running. */
export function atTime(world: World, sec: number, nowMs: number): World {
  return { ...world, sec: Math.max(0, sec), anchorMs: world.running ? nowMs : null };
}
