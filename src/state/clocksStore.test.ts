import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DAY, HOUR, MINUTE, YEAR } from "../constants/time";
import { ERA_YEAR } from "./persistence/constants";
import type { AppStore } from "./store";
import type { ClocksStore } from "./clocksStore";
import type { StorageLike } from "./persistence/appStorage";

// 14 Jan (day index 13) 11:42:07, Year 1245 — the demo seed moment.
const DEMO_SEC = ERA_YEAR * YEAR + 13 * DAY + 11 * HOUR + 42 * MINUTE + 7;
const NEW_WORLD_SEC = ERA_YEAR * YEAR;

const STORE_KEY = "dnd-time:v1";
const CLOCK_KEY = "dnd-time:v1:clock";

type Modules = {
  clocksStore: ClocksStore;
  store: AppStore;
  appStorage: StorageLike;
};

let current: Modules | null = null;

/**
 * The singletons bind to each other at import time, so every test re-imports
 * the module graph. In the vitest node environment `appStorage` falls back to
 * an in-memory storage — fresh per graph, no shared localStorage keys.
 */
async function freshModules(seedStorage?: (storage: StorageLike) => void): Promise<Modules> {
  vi.resetModules();
  const { appStorage } = await import("./persistence/appStorage");

  seedStorage?.(appStorage);
  const { store } = await import("./appStore");
  const { clocksStore } = await import("./clocksStore");

  current = { clocksStore, store, appStorage };

  return current;
}

function storedClock(storage: StorageLike): unknown {
  return JSON.parse(storage.getItem(CLOCK_KEY) ?? "null");
}

function storedWorldSec(storage: StorageLike, id: string): number | undefined {
  const shape = JSON.parse(storage.getItem(STORE_KEY) ?? "null") as { worlds: { id: string; sec: number }[] } | null;

  return shape?.worlds.find(world => world.id === id)?.sec;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});

afterEach(() => {
  current?.clocksStore.dispose();
  current?.store.dispose();
  current = null;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

type FakeEventTarget = {
  addEventListener(type: string, handler: (event: unknown) => void): void;
  removeEventListener(type: string, handler: (event: unknown) => void): void;
  dispatch(type: string): void;
};

function fakeEventTarget(): FakeEventTarget {
  const handlers = new Map<string, Set<(event: unknown) => void>>();

  return {
    addEventListener(type, handler) {
      const forType = handlers.get(type) ?? new Set<(event: unknown) => void>();

      forType.add(handler);
      handlers.set(type, forType);
    },
    removeEventListener(type, handler) {
      handlers.get(type)?.delete(handler);
    },
    dispatch(type) {
      for (const handler of [...(handlers.get(type) ?? [])]) handler({});
    },
  };
}

describe("clocksStore time flow", () => {
  it("runs on load: nowSec starts at the seeded time and follows the wall clock", async () => {
    const { clocksStore } = await freshModules();

    expect(clocksStore.running()).toBe(true);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC);
    vi.advanceTimersByTime(90_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 90);
  });

  it("publishes nowMs once per tick, not continuously", async () => {
    const { clocksStore } = await freshModules();

    vi.advanceTimersByTime(1_500);
    expect(clocksStore.nowMs()).toBe(1_001_000);
  });

  it("pause freezes time; play resumes from the frozen moment", async () => {
    const { clocksStore } = await freshModules();

    vi.advanceTimersByTime(5_000);
    clocksStore.pause();
    expect(clocksStore.running()).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 5);

    clocksStore.play();
    vi.advanceTimersByTime(2_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 7);
  });

  it("toggleRunning flips the state", async () => {
    const { clocksStore } = await freshModules();

    expect(clocksStore.running()).toBe(true);
    clocksStore.toggleRunning();
    expect(clocksStore.running()).toBe(false);
    clocksStore.toggleRunning();
    expect(clocksStore.running()).toBe(true);
  });

  it("stepTime works while paused and clamps at zero", async () => {
    const { clocksStore } = await freshModules();

    clocksStore.pause();
    clocksStore.setTime(50);
    clocksStore.stepTime(-3600);
    expect(clocksStore.nowSec()).toBe(0);
    clocksStore.stepTime(90);
    expect(clocksStore.nowSec()).toBe(90);
  });

  it("stepTime while running keeps the flow", async () => {
    const { clocksStore } = await freshModules();

    vi.advanceTimersByTime(10_000);
    clocksStore.stepTime(3600);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 10 + 3600);
    vi.advanceTimersByTime(5_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 10 + 3600 + 5);
    expect(clocksStore.running()).toBe(true);
  });

  it("setTime jumps and re-anchors a running clock", async () => {
    const { clocksStore } = await freshModules();

    clocksStore.setTime(86_400);
    expect(clocksStore.nowSec()).toBe(86_400);
    vi.advanceTimersByTime(2_000);
    expect(clocksStore.nowSec()).toBe(86_402);
    clocksStore.setTime(-99);
    expect(clocksStore.nowSec()).toBe(0);
  });

  it("nowSecFlooredToMinute floors to whole game minutes", async () => {
    const { clocksStore } = await freshModules();

    clocksStore.setTime(2 * MINUTE + 59);
    expect(clocksStore.nowSecFlooredToMinute()).toBe(2 * MINUTE);
  });

  it("hourOfDay is the fractional hour of day at minute precision", async () => {
    const { clocksStore } = await freshModules();

    clocksStore.setTime(DAY + 13 * HOUR + 30 * MINUTE + 59);
    expect(clocksStore.hourOfDay()).toBe(13.5);
  });
});

describe("clocksStore checkpoint", () => {
  it("writes the checkpoint every tick", async () => {
    const { clocksStore, store, appStorage } = await freshModules();

    vi.advanceTimersByTime(3_000);
    expect(storedClock(appStorage)).toEqual({ lastActiveWorldId: store.activeWorld().id, lastActiveTime: DEMO_SEC + 3 });
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 3);
  });

  it("a time mutation checkpoints immediately", async () => {
    const { clocksStore, store, appStorage } = await freshModules();

    clocksStore.setTime(12_345);
    expect(storedClock(appStorage)).toEqual({ lastActiveWorldId: store.activeWorld().id, lastActiveTime: 12_345 });
  });

  it("resumes from the checkpoint — the closed gap never counts", async () => {
    const world = { id: "w1", name: "Testland", sec: 100, tracks: [], events: [] };
    const snapshot = { v: 1, activeWorldId: "w1", worlds: [world], settings: {}, consent: null };
    const { clocksStore } = await freshModules(storage => {
      storage.setItem(STORE_KEY, JSON.stringify(snapshot));
      storage.setItem(CLOCK_KEY, JSON.stringify({ lastActiveWorldId: "w1", lastActiveTime: 105 }));
    });

    expect(clocksStore.nowSec()).toBe(105);
    expect(clocksStore.running()).toBe(true); // pause is never restored
  });

  it("ignores a checkpoint pointing at a different world", async () => {
    const world = { id: "w1", name: "Testland", sec: 100, tracks: [], events: [] };
    const snapshot = { v: 1, activeWorldId: "w1", worlds: [world], settings: {}, consent: null };
    const { clocksStore } = await freshModules(storage => {
      storage.setItem(STORE_KEY, JSON.stringify(snapshot));
      storage.setItem(CLOCK_KEY, JSON.stringify({ lastActiveWorldId: "ghost", lastActiveTime: 105 }));
    });

    expect(clocksStore.nowSec()).toBe(100);
  });

  it("refreshes the published now the moment the tab becomes visible again — the frozen interval can't be relied on", async () => {
    const documentTarget = Object.assign(fakeEventTarget(), { hidden: false });

    vi.stubGlobal("document", documentTarget);
    const { clocksStore } = await freshModules();

    vi.advanceTimersByTime(3_000);
    vi.setSystemTime(1_007_000); // time passed in the background — no interval fired
    documentTarget.dispatch("visibilitychange");

    expect(clocksStore.nowMs()).toBe(1_007_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 7);
  });

  it("going hidden writes nothing extra", async () => {
    const documentTarget = Object.assign(fakeEventTarget(), { hidden: false });

    vi.stubGlobal("document", documentTarget);
    const { appStorage } = await freshModules();

    vi.advanceTimersByTime(3_000);
    const checkpointBefore = appStorage.getItem(CLOCK_KEY);

    vi.setSystemTime(1_003_500);
    documentTarget.hidden = true;
    documentTarget.dispatch("visibilitychange");

    expect(appStorage.getItem(CLOCK_KEY)).toBe(checkpointBefore);
  });

  it("dispose stops the tick and the checkpointing", async () => {
    const { clocksStore, appStorage } = await freshModules();

    clocksStore.dispose();
    const checkpointBefore = appStorage.getItem(CLOCK_KEY);

    vi.advanceTimersByTime(10_000);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC);
    expect(appStorage.getItem(CLOCK_KEY)).toBe(checkpointBefore);
  });
});

describe("clocksStore world switching", () => {
  it("freezes the outgoing world at the switch moment and persists it immediately", async () => {
    const { clocksStore, store, appStorage } = await freshModules();
    const outgoingId = store.activeWorld().id;
    const added = store.addWorld("Avalon");

    if (!added.ok) throw new Error(added.error);
    vi.advanceTimersByTime(10_000);
    store.switchWorld(added.id);

    expect(store.worlds().find(world => world.id === outgoingId)?.sec).toBe(DEMO_SEC + 10);
    expect(storedWorldSec(appStorage, outgoingId)).toBe(DEMO_SEC + 10);
    expect(clocksStore.nowSec()).toBe(NEW_WORLD_SEC);
  });

  it("a backgrounded world does not tick: switching back resumes from the frozen time", async () => {
    const { clocksStore, store } = await freshModules();
    const outgoingId = store.activeWorld().id;
    const added = store.addWorld("Avalon");

    if (!added.ok) throw new Error(added.error);
    vi.advanceTimersByTime(10_000);
    store.switchWorld(added.id);

    vi.advanceTimersByTime(30_000); // Avalon's clock runs; Tumblewick stays frozen
    expect(clocksStore.nowSec()).toBe(NEW_WORLD_SEC + 30);

    store.switchWorld(outgoingId);
    expect(clocksStore.nowSec()).toBe(DEMO_SEC + 10);
    expect(store.worlds().find(world => world.id === added.id)?.sec).toBe(NEW_WORLD_SEC + 30);
  });

  it("keeps the paused state across a switch", async () => {
    const { clocksStore, store } = await freshModules();
    const added = store.addWorld("Avalon");

    if (!added.ok) throw new Error(added.error);
    clocksStore.pause();
    store.switchWorld(added.id);

    expect(clocksStore.running()).toBe(false);
    vi.advanceTimersByTime(10_000);
    expect(clocksStore.nowSec()).toBe(NEW_WORLD_SEC);
  });

  it("deleting the active world moves the clock to the new active world", async () => {
    const { clocksStore, store } = await freshModules();
    const doomedId = store.activeWorld().id;
    const added = store.addWorld("Avalon");

    if (!added.ok) throw new Error(added.error);
    store.deleteWorld(doomedId);

    expect(store.activeWorld().id).toBe(added.id);
    expect(clocksStore.nowSec()).toBe(NEW_WORLD_SEC);
  });
});
