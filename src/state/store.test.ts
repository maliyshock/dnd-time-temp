import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createAppStore } from "./store";
import { STORE_KEY, CLOCK_KEY, type StorageLike } from "./persistence/persistence";
import type { LastActiveClock, PersistShapeV1 } from "./types";

type CountingStorage = StorageLike & { writeCount: (key: string) => number };

function memStorage(): CountingStorage {
  const entries = new Map<string, string>();
  const writes = new Map<string, number>();

  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => {
      writes.set(key, (writes.get(key) ?? 0) + 1);
      entries.set(key, value);
    },
    writeCount: key => writes.get(key) ?? 0,
  };
}

function storedClock(storage: StorageLike): LastActiveClock {
  return JSON.parse(storage.getItem(CLOCK_KEY)!) as LastActiveClock;
}

function storedShape(storage: StorageLike): PersistShapeV1 {
  return JSON.parse(storage.getItem(STORE_KEY)!) as PersistShapeV1;
}

describe("store clock autosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("checkpoints the running clock every second without rewriting the full snapshot", () => {
    let currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });
    const initialSec = store.currentSec();
    const snapshotWrites = storage.writeCount(STORE_KEY);

    currentMs += 5000;
    vi.advanceTimersByTime(5000);

    expect(storedClock(storage)).toEqual({ lastActiveWorldId: store.activeWorld().id, lastActiveTime: initialSec + 5 });
    expect(storage.writeCount(STORE_KEY)).toBe(snapshotWrites);
    store.dispose();
  });

  it("a new store resumes from the checkpoint — the closed gap never counts", () => {
    let currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });
    const initialSec = store.currentSec();

    currentMs += 5000;
    vi.advanceTimersByTime(5000);
    store.dispose();

    currentMs += 60_000; // the tab was closed for a minute
    const reopened = createAppStore({ storage, now: () => currentMs });

    expect(reopened.currentSec()).toBe(initialSec + 5);
    reopened.dispose();
  });

  it("a time mutation checkpoints immediately", () => {
    const currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });

    store.setTime(12_345);

    expect(storedClock(storage).lastActiveTime).toBe(12_345);
    store.dispose();
  });

  it("stops the ticking writes while the active world is paused", () => {
    let currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });

    store.pause();
    currentMs += 2000;
    vi.advanceTimersByTime(2000); // flush the post-mutation throttled save
    const clockWrites = storage.writeCount(CLOCK_KEY);

    currentMs += 10_000;
    vi.advanceTimersByTime(10_000);

    expect(storage.writeCount(CLOCK_KEY)).toBe(clockWrites);
    store.dispose();
  });

  it("switching worlds folds the outgoing clock into the snapshot immediately", () => {
    let currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });
    const outgoing = store.activeWorld();
    const initialSec = store.currentSec();
    const added = store.addWorld("Avalon");

    if (!added.ok) throw new Error(added.error);
    currentMs += 10_000;
    vi.advanceTimersByTime(10_000);

    store.switchWorld(added.id);

    const shape = storedShape(storage);

    expect(shape.activeWorldId).toBe(added.id);
    expect(shape.worlds.find(world => world.id === outgoing.id)!.sec).toBe(initialSec + 10);
    expect(storedClock(storage).lastActiveWorldId).toBe(added.id);
    store.dispose();
  });

  it("stops autosaving after dispose", () => {
    let currentMs = 1_000_000;
    const storage = memStorage();
    const store = createAppStore({ storage, now: () => currentMs });

    store.dispose();
    const clockWrites = storage.writeCount(CLOCK_KEY);

    currentMs += 10_000;
    vi.advanceTimersByTime(10_000);

    expect(storage.writeCount(CLOCK_KEY)).toBe(clockWrites);
  });
});
