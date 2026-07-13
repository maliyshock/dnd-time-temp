import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createRoot } from "solid-js";
import { createClock, type Clock } from "./clock";
import { DAY, HOUR, MINUTE } from "../constants/time";

function withClock(run: (clock: Clock) => void): void {
  createRoot(dispose => {
    const clock = createClock({ store: { currentSecAt: ms => ms / 1000 } });

    run(clock);
    clock.dispose();
    dispose();
  });
}

describe("createClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("nowSec derives game seconds from the ticking wall clock", () => {
    withClock(clock => {
      expect(clock.nowSec()).toBe(0);
      vi.advanceTimersByTime(90_000);
      expect(clock.nowSec()).toBe(90);
    });
  });

  test("nowMs updates once per tick, not continuously", () => {
    withClock(clock => {
      vi.advanceTimersByTime(1_500);
      expect(clock.nowMs()).toBe(1_000);
    });
  });

  test("nowSecFlooredToMinute floors nowSec to whole minutes", () => {
    withClock(clock => {
      vi.advanceTimersByTime((2 * MINUTE + 59) * 1000);
      expect(clock.nowSecFlooredToMinute()).toBe(2 * MINUTE);
    });
  });

  test("hourOfDay is the fractional hour of day at minute precision", () => {
    withClock(clock => {
      vi.advanceTimersByTime((DAY + 13 * HOUR + 30 * MINUTE + 59) * 1000);
      expect(clock.hourOfDay()).toBe(13.5);
    });
  });

  test("dispose stops the tick", () => {
    withClock(clock => {
      clock.dispose();
      vi.advanceTimersByTime(5_000);
      expect(clock.nowSec()).toBe(0);
    });
  });
});
