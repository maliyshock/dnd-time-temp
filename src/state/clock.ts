import { createMemo, createSignal } from "solid-js";
import type { AppStore } from "./store";
import { DAY, HOUR, MINUTE } from "../constants/time";
import { floorToUnit } from "../utils/floorToUnit";
import { unitInPeriod } from "../utils/unitInPeriod";

const TICK_MS = 1000;

type CreateClockArgs = {
  store: Pick<AppStore, "currentSecAt">;
};

export type Clock = {
  /** Wall-clock ms, re-published once per tick (1 s), not continuously. */
  nowMs(): number;
  nowSec(): number;
  /** Notifies subscribers once per game minute, not on every tick. */
  nowSecFlooredToMinute(): number;
  /** Fractional hour of day (e.g. 13.5 at 13:30) at minute precision. */
  hourOfDay(): number;
  dispose(): void;
};

export function createClock({ store }: CreateClockArgs): Clock {
  const [nowMs, setNowMs] = createSignal(Date.now());
  const tick = (): void => {
    setNowMs(Date.now());
  };

  const interval = setInterval(tick, TICK_MS);

  // Background tabs throttle or pause timers. Game time stays correct because
  // it is anchor-derived, but the published "now" can be stale on return, so
  // refresh it the moment the tab becomes visible again.
  const onVisibility = (): void => {
    if (typeof document === "undefined" || !document.hidden) tick();
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
  }

  const nowSec = createMemo(() => store.currentSecAt(nowMs()));
  const nowSecFlooredToMinute = createMemo(() => floorToUnit(nowSec(), MINUTE));
  const hourOfDay = () => unitInPeriod({ seconds: nowSecFlooredToMinute(), unit: HOUR, per: DAY, shouldFloor: false });

  return {
    nowMs,
    nowSec,
    nowSecFlooredToMinute,
    hourOfDay,
    dispose() {
      clearInterval(interval);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    },
  };
}
