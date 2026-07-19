import { describe, it, expect } from "vitest";
import { restoreWorld } from "./restoreWorld";
import type { World } from "../../types";

function makePersisted(over: Partial<World> = {}): World {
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
    expect(restoreWorld(makePersisted({ sec: 1000 })).sec).toBe(1000);
  });

  it("clamps a negative persisted sec at zero", () => {
    expect(restoreWorld(makePersisted({ sec: -10 })).sec).toBe(0);
  });

  it("carries id, name, tracks and events through untouched", () => {
    const persisted = makePersisted();
    const world = restoreWorld(persisted);

    expect(world.id).toBe(persisted.id);
    expect(world.name).toBe(persisted.name);
    expect(world.tracks).toEqual(persisted.tracks);
    expect(world.events).toEqual(persisted.events);
  });
});
