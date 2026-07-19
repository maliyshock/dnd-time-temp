// Anchor-based time engine. A running clock stores game seconds (`sec`) plus
// the wall-clock instant (`anchorMs`) they were anchored at; current game time
// is derived, so a backgrounded tab stays correct with no ticking. All
// functions are pure — they never mutate the input clock.

import { MS_PER_SEC } from "../constants/time";

export type ClockState = {
  /** Game seconds at the anchor/pause moment, >= 0. */
  sec: number;
  running: boolean;
  /** Wall-clock ms when `sec` was anchored; null ⇔ paused. */
  anchorMs: number | null;
};

/** Current game seconds of a clock at wall-clock `nowMs`. Never below 0. */
export function secOf(clock: ClockState, nowMs: number): number {
  return clock.running && clock.anchorMs != null ? Math.max(0, clock.sec + (nowMs - clock.anchorMs) / MS_PER_SEC) : clock.sec;
}

/** Start the clock: anchor at `nowMs`. No-op if already running */
export function played(clock: ClockState, nowMs: number): ClockState {
  if (clock.running && clock.anchorMs != null) return clock;

  return { ...clock, running: true, anchorMs: nowMs };
}

/** Stop the clock: fold elapsed time into `sec`, clear the anchor. */
export function paused(clock: ClockState, nowMs: number): ClockState {
  return { sec: secOf(clock, nowMs), running: false, anchorMs: null };
}

/**
 * Step time by `deltaSec` (перемотка): works running or paused,
 * clamps at 0. A running clock re-anchors at `nowMs` so the flow continues
 * seamlessly from the stepped time.
 */
type SteppedArgs = { clock: ClockState; deltaSec: number; nowMs: number };

export function stepped({ clock, deltaSec, nowMs }: SteppedArgs): ClockState {
  const sec = Math.max(0, secOf(clock, nowMs) + deltaSec);

  return { ...clock, sec, anchorMs: clock.running ? nowMs : null };
}

type AtTimeArgs = { clock: ClockState; sec: number; nowMs: number };

/** Jump to an absolute game time (date/time picker). Clamps at 0; re-anchors if running. */
export function atTime({ clock, sec, nowMs }: AtTimeArgs): ClockState {
  return { ...clock, sec: Math.max(0, sec), anchorMs: clock.running ? nowMs : null };
}
