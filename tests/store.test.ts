import { describe, it, expect, afterEach, vi } from "vitest";
import { createAppStore, type AppStore } from "../src/state/store";
import { STORE_KEY, ERA_YEAR, type StorageLike } from "../src/state/persistence/persistence";
import { DAY, HOUR, MINUTE, YEAR } from "../src/constants/time";
import type { PersistShapeV1, TimeElement } from "../src/state/types";

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();

  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

const createdStores: AppStore[] = [];

function newStore(opts: Parameters<typeof createAppStore>[0]): AppStore {
  const store = createAppStore(opts);

  createdStores.push(store);

  return store;
}

/** Store wired to a fake storage. */
function makeStore() {
  const storage = memStorage();
  const store = newStore({ storage });

  return { store, storage };
}

function storedShape(storage: ReturnType<typeof memStorage>): PersistShapeV1 {
  return JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;
}

// 14 Jan (day index 13) 11:42:07, Year 1245.
const DEMO_SEC = ERA_YEAR * YEAR + 13 * DAY + 11 * HOUR + 42 * MINUTE + 7;
const NEW_WORLD_SEC = ERA_YEAR * YEAR;

afterEach(() => {
  while (createdStores.length) createdStores.pop()!.dispose();
  vi.useRealTimers();
});

describe("initial load", () => {
  it("seeds the demo world on empty storage", () => {
    const { store } = makeStore();

    expect(store.worlds()).toHaveLength(1);
    expect(store.activeWorld().name).toBe("Tumblewick");
    expect(store.activeWorld().sec).toBe(DEMO_SEC);
    expect(store.consent()).toBeNull();
    expect(store.settings.timeFormat).toBe("24h");
  });

  it("restores a persisted snapshot at exactly the saved sec", () => {
    const { store, storage } = makeStore();

    store.setWorldSec(store.activeWorld().id, DEMO_SEC + 10);

    const reopened = newStore({ storage });

    expect(reopened.activeWorld().sec).toBe(DEMO_SEC + 10);
  });
});

describe("world time", () => {
  it("setWorldSec writes a frozen time into the addressed world only", () => {
    const { store } = makeStore();
    const res = store.addWorld("Avalon");
    const avalonId = res.ok ? res.id : "";

    store.setWorldSec(avalonId, 777);
    expect(store.worlds().find(world => world.id === avalonId)?.sec).toBe(777);
    expect(store.activeWorld().sec).toBe(DEMO_SEC);
  });

  it("setWorldSec clamps at zero", () => {
    const { store } = makeStore();

    store.setWorldSec(store.activeWorld().id, -50);
    expect(store.activeWorld().sec).toBe(0);
  });

  it("setWorldSec with an unknown id is a no-op", () => {
    const { store } = makeStore();

    store.setWorldSec("ghost", 777);
    expect(store.activeWorld().sec).toBe(DEMO_SEC);
  });
});

describe("world CRUD", () => {
  it("addWorld validates: empty / whitespace name", () => {
    const { store } = makeStore();

    expect(store.addWorld("")).toEqual({ ok: false, error: "World name can't be empty." });
    expect(store.addWorld("   ")).toEqual({ ok: false, error: "World name can't be empty." });
    expect(store.worlds()).toHaveLength(1);
  });

  it("addWorld validates: duplicate name, case-insensitive and trimmed", () => {
    const { store } = makeStore();

    expect(store.addWorld("tumblewick")).toEqual({
      ok: false,
      error: "A world with this name already exists.",
    });
    expect(store.addWorld("  TUMBLEWICK  ")).toEqual({
      ok: false,
      error: "A world with this name already exists.",
    });
  });

  it("addWorld creates a world at year 1 day start with default tracks, no events", () => {
    const { store } = makeStore();
    const res = store.addWorld("  Avalon  ");

    expect(res.ok).toBe(true);
    const id = res.ok ? res.id : "";
    const w = store.worlds().find(x => x.id === id)!;

    expect(w.name).toBe("Avalon");
    expect(w.sec).toBe(NEW_WORLD_SEC);
    expect(w.tracks.map(t => t.name)).toEqual(["Travel & Exploration", "Quests & Objectives", "Threats & Encounters", "Birthdays"]);
    expect(w.events).toEqual([]);
    // adding does not steal the active world
    expect(store.activeWorld().name).toBe("Tumblewick");
  });

  it("renameWorld validates and excludes self from the duplicate check", () => {
    const { store } = makeStore();
    const res = store.addWorld("Avalon");
    const id = res.ok ? res.id : "";

    expect(store.renameWorld(id, " ")).toEqual({ ok: false, error: "World name can't be empty." });
    expect(store.renameWorld(id, "Tumblewick")).toEqual({
      ok: false,
      error: "A world with this name already exists.",
    });
    expect(store.renameWorld(id, "AVALON")).toEqual({ ok: true }); // self is excluded
    expect(store.renameWorld(id, "Eldermoor")).toEqual({ ok: true });
    expect(store.worlds().find(w => w.id === id)!.name).toBe("Eldermoor");
  });

  it("deleteWorld refuses to delete the last world (§4.2)", () => {
    const { store } = makeStore();

    expect(store.deleteWorld(store.activeWorld().id)).toBe(false);
    expect(store.worlds()).toHaveLength(1);
  });

  it("deleteWorld reassigns the active world when the active one is deleted", () => {
    const { store } = makeStore();
    const res = store.addWorld("Avalon");
    const otherId = res.ok ? res.id : "";
    const activeId = store.activeWorld().id;

    expect(store.deleteWorld(activeId)).toBe(true);
    expect(store.worlds()).toHaveLength(1);
    expect(store.activeWorld().id).toBe(otherId);
  });

  it("deleteWorld of a non-active world keeps the active one", () => {
    const { store } = makeStore();
    const res = store.addWorld("Avalon");
    const otherId = res.ok ? res.id : "";

    expect(store.deleteWorld(otherId)).toBe(true);
    expect(store.activeWorld().name).toBe("Tumblewick");
  });

  it("deleteWorld returns false for an unknown id", () => {
    const { store } = makeStore();

    store.addWorld("Avalon");
    expect(store.deleteWorld("ghost")).toBe(false);
    expect(store.worlds()).toHaveLength(2);
  });

  it("switchWorld changes the active world and leaves worlds' times untouched", () => {
    const { store } = makeStore();
    const res = store.addWorld("Avalon");
    const avalonId = res.ok ? res.id : "";
    const tumbleId = store.activeWorld().id;

    store.switchWorld(avalonId);
    expect(store.activeWorld().id).toBe(avalonId);
    expect(store.worlds().find(w => w.id === tumbleId)!.sec).toBe(DEMO_SEC);

    store.switchWorld("ghost");
    expect(store.activeWorld().id).toBe(avalonId);
  });
});

describe("tracks", () => {
  it("upsertTrack adds a new track and updates an existing one", () => {
    const { store } = makeStore();
    const before = store.activeWorld().tracks.length;

    store.upsertTrack({ id: "t-new", name: "Weather", icon: "globe" });
    expect(store.activeWorld().tracks).toHaveLength(before + 1);
    store.upsertTrack({ id: "t-new", name: "Omens", icon: null });
    const t = store.activeWorld().tracks.find(x => x.id === "t-new")!;

    expect(t.name).toBe("Omens");
    expect(t.icon).toBeNull();
    expect(store.activeWorld().tracks).toHaveLength(before + 1);
  });

  it("upsertTrack trims the name and ignores empty names", () => {
    const { store } = makeStore();
    const before = store.activeWorld().tracks.length;

    store.upsertTrack({ id: "t-x", name: "   ", icon: null });
    expect(store.activeWorld().tracks).toHaveLength(before);
    store.upsertTrack({ id: "t-x", name: "  Rumors  ", icon: null });
    expect(store.activeWorld().tracks.find(x => x.id === "t-x")!.name).toBe("Rumors");
  });

  it("deleteTrack removes the track and its events", () => {
    const { store } = makeStore();
    const victim = store.activeWorld().tracks[0];
    const hadEvents = store.activeWorld().events.some(e => e.trackId === victim.id);

    expect(hadEvents).toBe(true);
    expect(store.deleteTrack(victim.id)).toBe(true);
    expect(store.activeWorld().tracks.some(t => t.id === victim.id)).toBe(false);
    expect(store.activeWorld().events.some(e => e.trackId === victim.id)).toBe(false);
  });

  it("the last track can't be deleted", () => {
    const { store } = makeStore();
    const tracks = [...store.activeWorld().tracks];

    for (let i = 0; i < tracks.length - 1; i++) {
      expect(store.deleteTrack(tracks[i].id)).toBe(true);
    }

    const last = tracks[tracks.length - 1];

    expect(store.deleteTrack(last.id)).toBe(false);
    expect(store.activeWorld().tracks).toHaveLength(1);
  });

  it("deleteTrack with an unknown id is a no-op returning false", () => {
    const { store } = makeStore();

    expect(store.deleteTrack("nope")).toBe(false);
    expect(store.activeWorld().tracks.length).toBeGreaterThan(1);
  });
});

describe("events", () => {
  const ev = (over: Partial<TimeElement> = {}): TimeElement => ({
    id: "e-test",
    trackId: "",
    title: "Test event",
    description: "",
    startSec: 1000,
    durSec: 600,
    color: "blue",
    ...over,
  });

  it("upsertEvent adds a new event to the active world", () => {
    const { store } = makeStore();
    const trackId = store.activeWorld().tracks[0].id;

    store.upsertEvent(ev({ trackId }));
    const got = store.activeWorld().events.find(e => e.id === "e-test")!;

    expect(got.title).toBe("Test event");
    expect(got.startSec).toBe(1000);
    expect(got.durSec).toBe(600);
  });

  it("upsertEvent updates an existing event by id", () => {
    const { store } = makeStore();
    const trackId = store.activeWorld().tracks[0].id;

    store.upsertEvent(ev({ trackId }));
    const before = store.activeWorld().events.length;

    store.upsertEvent(ev({ trackId, title: "Renamed", durSec: 60 }));
    expect(store.activeWorld().events.length).toBe(before);
    const got = store.activeWorld().events.find(e => e.id === "e-test")!;

    expect(got.title).toBe("Renamed");
    expect(got.durSec).toBe(60);
  });

  it("upsertEvent clamps startSec at 0 and floors durSec to an integer >= 1", () => {
    const { store } = makeStore();
    const trackId = store.activeWorld().tracks[0].id;

    store.upsertEvent(ev({ trackId, startSec: -50, durSec: 0.4 }));
    let got = store.activeWorld().events.find(e => e.id === "e-test")!;

    expect(got.startSec).toBe(0);
    expect(got.durSec).toBe(1);
    store.upsertEvent(ev({ trackId, startSec: 10, durSec: 5.7 }));
    got = store.activeWorld().events.find(e => e.id === "e-test")!;
    expect(got.durSec).toBe(5);
  });

  it("deleteEvent removes the event from the active world", () => {
    const { store } = makeStore();
    const seedCount = store.activeWorld().events.length;
    const victim = store.activeWorld().events[0].id;

    store.deleteEvent(victim);
    expect(store.activeWorld().events.length).toBe(seedCount - 1);
    expect(store.activeWorld().events.some(e => e.id === victim)).toBe(false);
  });
});

describe("settings & consent", () => {
  it("setSetting updates the reactive settings object", () => {
    const { store } = makeStore();

    expect(store.settings.timeFormat).toBe("24h");
    store.setSetting("timeFormat", "12h");
    expect(store.settings.timeFormat).toBe("12h");
    store.setSetting("trackLabelMode", "icon");
    expect(store.settings.trackLabelMode).toBe("icon");
    expect(store.settings.showSun).toBe(true); // others untouched
  });

  it("setConsent records the choice", () => {
    const { store } = makeStore();

    store.setConsent("accepted");
    expect(store.consent()).toBe("accepted");
    store.setConsent("declined");
    expect(store.consent()).toBe("declined");
  });
});

describe("toasts", () => {
  it("pushToast adds, dismissToast removes by id", () => {
    const { store } = makeStore();

    store.pushToast("first");
    store.pushToast("second");
    expect(store.toasts().map(t => t.message)).toEqual(["first", "second"]);
    const firstId = store.toasts()[0].id;

    store.dismissToast(firstId);
    expect(store.toasts().map(t => t.message)).toEqual(["second"]);
  });

  it("toasts auto-dismiss after 3.5 s", () => {
    vi.useFakeTimers();
    const { store } = makeStore();

    store.pushToast("ephemeral");
    expect(store.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(3_499);
    expect(store.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(store.toasts()).toHaveLength(0);
  });
});

describe("persistence wiring", () => {
  it("seeds are persisted immediately on first run (§4.8)", () => {
    const { storage } = makeStore();
    const shape = storedShape(storage);

    expect(shape.v).toBe(1);
    expect(shape.worlds).toHaveLength(1);
  });

  it("every mutation is persisted immediately", () => {
    const { store, storage } = makeStore();

    store.addWorld("Avalon");
    store.setSetting("showStars", false);
    store.setConsent("accepted");
    const shape = storedShape(storage);

    expect(shape.v).toBe(1);
    expect(shape.worlds).toHaveLength(2);
    expect(shape.settings.showStars).toBe(false);
    expect(shape.consent).toBe("accepted");
  });

  it("a new store picks up where the previous one left off", () => {
    const { store, storage } = makeStore();

    store.setWorldSec(store.activeWorld().id, DEMO_SEC + 5);
    store.setSetting("timeFormat", "12h");

    const store2 = newStore({ storage });

    expect(store2.activeWorld().sec).toBe(DEMO_SEC + 5);
    expect(store2.settings.timeFormat).toBe("12h");
  });
});

describe("dispose", () => {
  it("clears pending toast auto-dismiss timers", () => {
    vi.useFakeTimers();
    const { store } = makeStore();

    store.pushToast("boom");
    expect(store.toasts()).toHaveLength(1);
    store.dispose();
    vi.advanceTimersByTime(10_000);
    expect(store.toasts()).toHaveLength(1); // timer was cleared, no auto-dismiss
  });
});

describe("dialog targets", () => {
  it("start empty", () => {
    const { store } = makeStore();

    expect(store.dialogEvent()).toBeNull();
    expect(store.editingTrackId()).toBeNull();
  });

  it("record a new-event target from a timeline position", () => {
    const { store } = makeStore();

    store.setDialogEvent({ trackId: "t1", startSec: 7200 });
    expect(store.dialogEvent()).toEqual({ trackId: "t1", startSec: 7200 });
  });

  it("record an existing-event target with its id", () => {
    const { store } = makeStore();

    store.setDialogEvent({ trackId: "t1", startSec: 7200, id: "e1" });
    expect(store.dialogEvent()).toEqual({ trackId: "t1", startSec: 7200, id: "e1" });

    store.setDialogEvent(null);
    expect(store.dialogEvent()).toBeNull();
  });

  it("record which track is being edited", () => {
    const { store } = makeStore();

    store.setEditingTrackId("t1");
    expect(store.editingTrackId()).toBe("t1");
  });

  it("are not persisted", () => {
    const { store, storage } = makeStore();

    store.setDialogEvent({ trackId: "t1", startSec: 0, id: "e1" });
    store.setSetting("timeFormat", "12h");

    const reloaded = newStore({ storage });

    expect(reloaded.dialogEvent()).toBeNull();
  });
});
