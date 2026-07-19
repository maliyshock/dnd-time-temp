import { createEffect, createMemo, createRoot, createSignal, on } from "solid-js";
import { store } from "./appStore";
import { atTime, paused, played, secOf, stepped, type ClockState } from "./timeEngine";
import { appStorage } from "./persistence/appStorage";
import { loadClock, saveClock } from "./persistence/clockCheckpoint";
import { MINUTE } from "../constants/time";
import { floorToUnit } from "../utils/floorToUnit";
import { hourOfDay as hourOfDayOf } from "../utils/skymath";

const TICK_MS = 1000;

export type ClocksStore = {
  /** Wall-clock ms, re-published once per tick (1 s), not continuously. */
  nowMs(): number;
  nowSec(): number;
  /** Notifies subscribers once per game minute, not on every tick. */
  nowSecFlooredToMinute(): number;
  /** Fractional hour of day (e.g. 13.5 at 13:30) at minute precision. */
  hourOfDay(): number;
  running(): boolean;
  play(): void;
  pause(): void;
  toggleRunning(): void;
  stepTime(deltaSec: number): void;
  setTime(sec: number): void;
  dispose(): void;
};

// Pause is never restored — time always runs on load. The checkpoint (written
// every tick) beats the snapshot: it carries the time ticked since the last
// world mutation was saved.
function initialClockState(): ClockState {
  const world = store.activeWorld();
  const checkpoint = loadClock(appStorage);
  const sec = checkpoint !== null && checkpoint.lastActiveWorldId === world.id ? Math.max(0, checkpoint.lastActiveTime) : world.sec;

  return { sec, running: true, anchorMs: Date.now() };
}

function createClocksStore(): ClocksStore {
  return createRoot(dispose => {
    const [clock, setClock] = createSignal<ClockState>(initialClockState());
    const [nowMs, setNowMs] = createSignal(Date.now());

    const checkpoint = (): void => {
      saveClock(appStorage, { lastActiveWorldId: store.activeWorld().id, lastActiveTime: secOf(clock(), Date.now()) });
    };

    const tick = (): void => {
      setNowMs(Date.now());
      checkpoint();
    };

    const interval = setInterval(tick, TICK_MS);

    // Background tabs throttle or freeze timers. Game time stays correct
    // because it is anchor-derived, but the published "now" goes stale while
    // hidden — so it is refreshed the moment visibility returns; going hidden
    // writes nothing (the last tick's checkpoint is at most 1 s old).
    const refreshOnReturn = (): void => {
      if (!document.hidden) {
        tick();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", refreshOnReturn);
    }

    // World switch: freeze the current time into the outgoing world, then read
    // the incoming world's frozen time. Worlds never tick in the background.
    createEffect(
      on(
        () => store.activeWorld().id,
        (worldId, prevWorldId) => {
          if (prevWorldId === undefined || worldId === prevWorldId) return;
          store.setWorldSec(prevWorldId, secOf(clock(), Date.now()));
          setClock(state => ({ sec: store.activeWorld().sec, running: state.running, anchorMs: state.running ? Date.now() : null }));
          tick();
        },
        { defer: true },
      ),
    );

    const mutateClock = (update: (state: ClockState) => ClockState): void => {
      setClock(update);
      tick();
    };

    const playClock = (): void => mutateClock(state => played(state, Date.now()));
    const pauseClock = (): void => mutateClock(state => paused(state, Date.now()));

    const nowSec = createMemo(() => secOf(clock(), nowMs()));
    const nowSecFlooredToMinute = createMemo(() => floorToUnit(nowSec(), MINUTE));

    return {
      nowMs,
      nowSec,
      nowSecFlooredToMinute,
      hourOfDay: () => hourOfDayOf(nowSecFlooredToMinute()),
      running: () => clock().running,
      play: playClock,
      pause: pauseClock,
      toggleRunning: () => (clock().running ? pauseClock() : playClock()),
      stepTime: deltaSec => mutateClock(state => stepped({ clock: state, deltaSec, nowMs: Date.now() })),
      setTime: sec => mutateClock(state => atTime({ clock: state, sec, nowMs: Date.now() })),
      dispose: () => {
        clearInterval(interval);
        if (typeof document !== "undefined") {
          document.removeEventListener("visibilitychange", refreshOnReturn);
        }

        dispose();
      },
    };
  });
}

export const clocksStore = createClocksStore();
