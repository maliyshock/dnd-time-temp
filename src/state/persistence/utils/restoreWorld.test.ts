import { describe, it, expect } from "vitest";
import { restoreWorld } from "./restoreWorld";
import type { PersistedWorld } from "../../types";

function makePersisted(over: Partial<PersistedWorld> = {}): PersistedWorld {
  return {
    id: "w1",
    name: "World",
    sec: 1000,
    tracks: [{ id: "t1", name: "Track", icon: null }],
    events: [{ id: "e1", trackId: "t1", title: "E", description: "", startSec: 0, durSec: 1, color: "blue" }],
    ...over,
  };
}

describe("restoreWorld", () => {
  it("restores exactly the saved sec — time closed with the tab never catches up", () => {
    const world = restoreWorld(makePersisted({ sec: 1000 }), 110_000);

    expect(world.sec).toBe(1000);
  });

  it("resumes running and anchors at nowMs", () => {
    const world = restoreWorld(makePersisted(), 110_000);

    expect(world.running).toBe(true);
    expect(world.anchorMs).toBe(110_000);
  });

  it("clamps a negative persisted sec at zero", () => {
    expect(restoreWorld(makePersisted({ sec: -10 }), 100_000).sec).toBe(0);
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
