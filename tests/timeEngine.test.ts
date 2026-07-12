import { describe, it, expect } from "vitest";
import { secOf, played, paused, stepped, atTime } from "../src/state/timeEngine";
import type { World } from "../src/state/types";

const world = (over: Partial<World> = {}): World => ({
  id: "w1",
  name: "Testland",
  sec: 100,
  running: false,
  anchorMs: null,
  tracks: [],
  events: [],
  ...over,
});

describe("secOf", () => {
  it("returns stored sec for a paused world regardless of now", () => {
    expect(secOf(world({ sec: 42 }), 999_999)).toBe(42);
  });

  it("adds elapsed wall-clock seconds for a running world", () => {
    const w = world({ sec: 100, running: true, anchorMs: 10_000 });

    expect(secOf(w, 10_000)).toBe(100);
    expect(secOf(w, 11_500)).toBe(101.5);
    expect(secOf(w, 70_000)).toBe(160);
  });

  it("clamps at zero when the anchor is in the future (clock skew)", () => {
    const w = world({ sec: 1, running: true, anchorMs: 10_000 });

    expect(secOf(w, 5_000)).toBe(0);
  });

  it("falls back to stored sec when running but anchorMs is null", () => {
    const w = world({ sec: 77, running: true, anchorMs: null });

    expect(secOf(w, 123_456)).toBe(77);
  });
});

describe("played", () => {
  it("starts a paused world: running true, anchored at nowMs, sec unchanged", () => {
    const w = world({ sec: 500 });
    const r = played(w, 20_000);

    expect(r.running).toBe(true);
    expect(r.anchorMs).toBe(20_000);
    expect(r.sec).toBe(500);
  });

  it("is a no-op when already running (keeps the original anchor)", () => {
    const w = world({ sec: 500, running: true, anchorMs: 10_000 });
    const r = played(w, 20_000);

    expect(r.running).toBe(true);
    expect(r.anchorMs).toBe(10_000);
    expect(r.sec).toBe(500);
    // time computed later still includes everything since the original anchor
    expect(secOf(r, 30_000)).toBe(520);
  });

  it("does not mutate the input world", () => {
    const w = world({ sec: 500 });

    played(w, 20_000);
    expect(w.running).toBe(false);
    expect(w.anchorMs).toBeNull();
  });
});

describe("paused", () => {
  it("folds elapsed time into sec and clears the anchor", () => {
    const w = world({ sec: 100, running: true, anchorMs: 10_000 });
    const r = paused(w, 25_000);

    expect(r.sec).toBe(115);
    expect(r.running).toBe(false);
    expect(r.anchorMs).toBeNull();
  });

  it("is stable on an already-paused world", () => {
    const w = world({ sec: 100 });
    const r = paused(w, 99_000);

    expect(r.sec).toBe(100);
    expect(r.running).toBe(false);
    expect(r.anchorMs).toBeNull();
  });

  it("does not mutate the input world", () => {
    const w = world({ sec: 100, running: true, anchorMs: 10_000 });

    paused(w, 25_000);
    expect(w.sec).toBe(100);
    expect(w.running).toBe(true);
  });
});

describe("stepped", () => {
  it("steps a paused world forward and backward", () => {
    const w = world({ sec: 100 });

    expect(stepped(w, 50, 0).sec).toBe(150);
    expect(stepped(w, -30, 0).sec).toBe(70);
  });

  it("clamps at zero when stepping back past the epoch (paused)", () => {
    const r = stepped(world({ sec: 10 }), -100, 0);

    expect(r.sec).toBe(0);
    expect(r.running).toBe(false);
    expect(r.anchorMs).toBeNull();
  });

  it("steps a running world: folds elapsed time, applies delta, re-anchors at nowMs", () => {
    const w = world({ sec: 100, running: true, anchorMs: 10_000 });
    const r = stepped(w, 3600, 20_000); // 10 s elapsed

    expect(r.sec).toBe(100 + 10 + 3600);
    expect(r.running).toBe(true);
    expect(r.anchorMs).toBe(20_000);
  });

  it("clamps at zero while running and stays running", () => {
    const w = world({ sec: 5, running: true, anchorMs: 10_000 });
    const r = stepped(w, -86400, 12_000);

    expect(r.sec).toBe(0);
    expect(r.running).toBe(true);
    expect(r.anchorMs).toBe(12_000);
  });
});

describe("atTime", () => {
  it("sets absolute time on a paused world", () => {
    const r = atTime(world({ sec: 100 }), 5000, 0);

    expect(r.sec).toBe(5000);
    expect(r.running).toBe(false);
    expect(r.anchorMs).toBeNull();
  });

  it("clamps negative targets at zero", () => {
    expect(atTime(world({ sec: 100 }), -5, 0).sec).toBe(0);
  });

  it("re-anchors a running world at nowMs", () => {
    const w = world({ sec: 100, running: true, anchorMs: 10_000 });
    const r = atTime(w, 7777, 60_000);

    expect(r.sec).toBe(7777);
    expect(r.running).toBe(true);
    expect(r.anchorMs).toBe(60_000);
    expect(secOf(r, 61_000)).toBe(7778);
  });
});
