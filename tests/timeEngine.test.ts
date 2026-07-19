import { describe, it, expect } from "vitest";
import { secOf, played, paused, stepped, atTime, type ClockState } from "../src/state/timeEngine";

const clock = (over: Partial<ClockState> = {}): ClockState => ({
  sec: 100,
  running: false,
  anchorMs: null,
  ...over,
});

describe("secOf", () => {
  it("returns stored sec for a paused clock regardless of now", () => {
    expect(secOf(clock({ sec: 42 }), 999_999)).toBe(42);
  });

  it("adds elapsed wall-clock seconds for a running clock", () => {
    const running = clock({ sec: 100, running: true, anchorMs: 10_000 });

    expect(secOf(running, 10_000)).toBe(100);
    expect(secOf(running, 11_500)).toBe(101.5);
    expect(secOf(running, 70_000)).toBe(160);
  });

  it("clamps at zero when the anchor is in the future (clock skew)", () => {
    const running = clock({ sec: 1, running: true, anchorMs: 10_000 });

    expect(secOf(running, 5_000)).toBe(0);
  });

  it("falls back to stored sec when running but anchorMs is null", () => {
    const broken = clock({ sec: 77, running: true, anchorMs: null });

    expect(secOf(broken, 123_456)).toBe(77);
  });
});

describe("played", () => {
  it("starts a paused clock: running true, anchored at nowMs, sec unchanged", () => {
    const result = played(clock({ sec: 500 }), 20_000);

    expect(result.running).toBe(true);
    expect(result.anchorMs).toBe(20_000);
    expect(result.sec).toBe(500);
  });

  it("is a no-op when already running (keeps the original anchor)", () => {
    const running = clock({ sec: 500, running: true, anchorMs: 10_000 });
    const result = played(running, 20_000);

    expect(result.running).toBe(true);
    expect(result.anchorMs).toBe(10_000);
    expect(result.sec).toBe(500);
    // time computed later still includes everything since the original anchor
    expect(secOf(result, 30_000)).toBe(520);
  });

  it("does not mutate the input clock", () => {
    const paused_ = clock({ sec: 500 });

    played(paused_, 20_000);
    expect(paused_.running).toBe(false);
    expect(paused_.anchorMs).toBeNull();
  });
});

describe("paused", () => {
  it("folds elapsed time into sec and clears the anchor", () => {
    const running = clock({ sec: 100, running: true, anchorMs: 10_000 });
    const result = paused(running, 25_000);

    expect(result.sec).toBe(115);
    expect(result.running).toBe(false);
    expect(result.anchorMs).toBeNull();
  });

  it("is stable on an already-paused clock", () => {
    const result = paused(clock({ sec: 100 }), 99_000);

    expect(result.sec).toBe(100);
    expect(result.running).toBe(false);
    expect(result.anchorMs).toBeNull();
  });

  it("does not mutate the input clock", () => {
    const running = clock({ sec: 100, running: true, anchorMs: 10_000 });

    paused(running, 25_000);
    expect(running.sec).toBe(100);
    expect(running.running).toBe(true);
  });
});

describe("stepped", () => {
  it("steps a paused clock forward and backward", () => {
    const paused_ = clock({ sec: 100 });

    expect(stepped({ clock: paused_, deltaSec: 50, nowMs: 0 }).sec).toBe(150);
    expect(stepped({ clock: paused_, deltaSec: -30, nowMs: 0 }).sec).toBe(70);
  });

  it("clamps at zero when stepping back past the epoch (paused)", () => {
    const result = stepped({ clock: clock({ sec: 10 }), deltaSec: -100, nowMs: 0 });

    expect(result.sec).toBe(0);
    expect(result.running).toBe(false);
    expect(result.anchorMs).toBeNull();
  });

  it("steps a running clock: folds elapsed time, applies delta, re-anchors at nowMs", () => {
    const running = clock({ sec: 100, running: true, anchorMs: 10_000 });
    const result = stepped({ clock: running, deltaSec: 3600, nowMs: 20_000 }); // 10 s elapsed

    expect(result.sec).toBe(100 + 10 + 3600);
    expect(result.running).toBe(true);
    expect(result.anchorMs).toBe(20_000);
  });

  it("clamps at zero while running and stays running", () => {
    const running = clock({ sec: 5, running: true, anchorMs: 10_000 });
    const result = stepped({ clock: running, deltaSec: -86400, nowMs: 12_000 });

    expect(result.sec).toBe(0);
    expect(result.running).toBe(true);
    expect(result.anchorMs).toBe(12_000);
  });
});

describe("atTime", () => {
  it("sets absolute time on a paused clock", () => {
    const result = atTime({ clock: clock({ sec: 100 }), sec: 5000, nowMs: 0 });

    expect(result.sec).toBe(5000);
    expect(result.running).toBe(false);
    expect(result.anchorMs).toBeNull();
  });

  it("clamps negative targets at zero", () => {
    expect(atTime({ clock: clock({ sec: 100 }), sec: -5, nowMs: 0 }).sec).toBe(0);
  });

  it("re-anchors a running clock at nowMs", () => {
    const running = clock({ sec: 100, running: true, anchorMs: 10_000 });
    const result = atTime({ clock: running, sec: 7777, nowMs: 60_000 });

    expect(result.sec).toBe(7777);
    expect(result.running).toBe(true);
    expect(result.anchorMs).toBe(60_000);
    expect(secOf(result, 61_000)).toBe(7778);
  });
});
