import { describe, it, expect } from "vitest";
import { restoreWorld } from "./restoreWorld";
import type { PersistedWorld } from "../../types";

function makePersisted(over: Partial<PersistedWorld> = {}): PersistedWorld {
  return {
    id: "w1",
    name: "World",
    sec: 1000,
    running: true,
    savedAtMs: 50_000,
    tracks: [{ id: "t1", name: "Track", icon: null }],
    events: [{ id: "e1", trackId: "t1", title: "E", description: "", startSec: 0, durSec: 1, color: "blue" }],
    ...over,
  };
}

describe("restoreWorld", () => {
  it("catches up a world saved running by the elapsed real time", () => {
    const world = restoreWorld(makePersisted({ sec: 1000, savedAtMs: 50_000 }), 110_000);

    expect(world.sec).toBe(1060);
  });

  it("does not catch up a world saved paused", () => {
    const world = restoreWorld(makePersisted({ running: false, sec: 2000, savedAtMs: 50_000 }), 110_000);

    expect(world.sec).toBe(2000);
  });

  it("always resumes running and re-anchors at nowMs", () => {
    const fromRunning = restoreWorld(makePersisted({ running: true }), 110_000);
    const fromPaused = restoreWorld(makePersisted({ running: false }), 110_000);

    expect(fromRunning.running).toBe(true);
    expect(fromPaused.running).toBe(true);
    expect(fromRunning.anchorMs).toBe(110_000);
    expect(fromPaused.anchorMs).toBe(110_000);
  });

  it("clamps a negative resulting sec at zero", () => {
    expect(restoreWorld(makePersisted({ running: false, sec: -10 }), 100_000).sec).toBe(0);
    expect(restoreWorld(makePersisted({ running: true, sec: 5, savedAtMs: 100_000 }), 0).sec).toBe(0);
  });

  it("carries id, name, tracks and events through untouched", () => {
    const persisted = makePersisted();
    const world = restoreWorld(persisted, 110_000);

    expect(world.id).toBe(persisted.id);
    expect(world.name).toBe(persisted.name);
    expect(world.tracks).toEqual(persisted.tracks);
    expect(world.events).toEqual(persisted.events);
  });
});
