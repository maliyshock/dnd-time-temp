// Anchor-based time engine. A running world stores game seconds
// (`sec`) plus the wall-clock instant (`anchorMs`) they were anchored at;
// current game time is derived, so a backgrounded tab stays correct with
// no ticking. All functions are pure — they never mutate `w`.

import type { World } from "./types";
import { MS_PER_SEC } from "../constants/time";

/** Current game seconds of a world at wall-clock `nowMs`. Never below 0. */
export function secOf(world: Pick<World, "sec" | "running" | "anchorMs">, nowMs: number): number {
  return world.running && world.anchorMs != null ? Math.max(0, world.sec + (nowMs - world.anchorMs) / MS_PER_SEC) : world.sec;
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
 * Step time by `deltaSec` (перемотка): works running or paused,
 * clamps at 0. A running world re-anchors at `nowMs` so the flow continues
 * seamlessly from the stepped time.
 */
type SteppedArgs = { world: World; deltaSec: number; nowMs: number };

export function stepped({ world, deltaSec, nowMs }: SteppedArgs): World {
  const sec = Math.max(0, secOf(world, nowMs) + deltaSec);

  return { ...world, sec, anchorMs: world.running ? nowMs : null };
}

type AtTimeArgs = { world: World; sec: number; nowMs: number };

/** Jump to an absolute game time (date/time picker). Clamps at 0; re-anchors if running. */
export function atTime({ world, sec, nowMs }: AtTimeArgs): World {
  return { ...world, sec: Math.max(0, sec), anchorMs: world.running ? nowMs : null };
}
