import { describe, it, expect, afterEach, vi } from "vitest";
import { createAppStore, type AppStore } from "../src/state/store";
import { STORE_KEY, save, load, ERA_YEAR, type StorageLike, type Snapshot } from "../src/state/persistence/persistence";
import { secOf } from "../src/state/timeEngine";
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

/** Store wired to a fake clock + fake storage. */
function makeStore(startMs = 1_000_000) {
  const clock = { t: startMs };
  const storage = memStorage();
  const store = newStore({ storage, now: () => clock.t });

  return { store, clock, storage };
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
    expect(store.running()).toBe(true);
    expect(store.currentSec()).toBe(DEMO_SEC);
    expect(store.consent()).toBeNull();
    expect(store.settings.timeFormat).toBe("24h");
  });

  it("restores a persisted snapshot at exactly the saved sec — no catch-up over the closed gap", () => {
    const storage = memStorage();
    const seeded = load(storage, 0); // demo
    const runningWorlds = seeded.worlds.map(w => ({ ...w, running: true, anchorMs: 0 }));
    const snap: Snapshot = { ...seeded, worlds: runningWorlds };

    save({ storage, snapshot: snap, nowMs: 10_000 });

    const store = newStore({ storage, now: () => 70_000 }); // 60 s later

    expect(store.running()).toBe(true);
    expect(store.currentSec()).toBe(DEMO_SEC + 10); // 10 s ran before save; the closed 60 s don't count
  });
});

describe("play / pause / step / setTime", () => {
  it("play starts the clock; currentSec follows the fake clock", () => {
    const { store, clock } = makeStore();

    store.play();
    expect(store.running()).toBe(true);
    clock.t += 10_000;
    expect(store.currentSec()).toBe(DEMO_SEC + 10);
    expect(store.currentSecAt(clock.t + 5_000)).toBe(DEMO_SEC + 15);
  });

  it("play is a no-op while already running (anchor preserved)", () => {
    const { store, clock } = makeStore();

    store.play();
    clock.t += 1_000;
    store.play();
    clock.t += 1_000;
    expect(store.currentSec()).toBe(DEMO_SEC + 2);
  });

  it("pause folds elapsed time and freezes the clock", () => {
    const { store, clock } = makeStore();

    store.play();
    clock.t += 5_000;
    store.pause();
    expect(store.running()).toBe(false);
    expect(store.currentSec()).toBe(DEMO_SEC + 5);
    clock.t += 60_000;
    expect(store.currentSec()).toBe(DEMO_SEC + 5);
  });

  it("toggleRunning flips the state", () => {
    const { store } = makeStore();

    expect(store.running()).toBe(true); // seed starts running
    store.toggleRunning();
    expect(store.running()).toBe(false);
    store.toggleRunning();
    expect(store.running()).toBe(true);
  });

  it("stepTime works while paused and clamps at zero", () => {
    const { store } = makeStore();

    store.setTime(50);
    store.stepTime(-3600);
    expect(store.currentSec()).toBe(0);
    store.stepTime(90);
    expect(store.currentSec()).toBe(90);
  });

  it("stepTime works while running without losing flow (§4.1.6)", () => {
    const { store, clock } = makeStore();

    store.play();
    clock.t += 10_000;
    store.stepTime(3600);
    expect(store.currentSec()).toBe(DEMO_SEC + 10 + 3600);
    clock.t += 5_000;
    expect(store.currentSec()).toBe(DEMO_SEC + 10 + 3600 + 5);
    expect(store.running()).toBe(true);
  });

  it("setTime jumps and re-anchors a running clock", () => {
    const { store, clock } = makeStore();

    store.play();
    clock.t += 10_000;
    store.setTime(86_400);
    expect(store.currentSec()).toBe(86_400);
    clock.t += 2_000;
    expect(store.currentSec()).toBe(86_402);
    store.setTime(-99);
    expect(store.currentSec()).toBe(0);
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

  it("addWorld creates a paused world at year 1 day start with default tracks, no events", () => {
    const { store } = makeStore();
    const res = store.addWorld("  Avalon  ");

    expect(res.ok).toBe(true);
    const id = res.ok ? res.id : "";
    const w = store.worlds().find(x => x.id === id)!;

    expect(w.name).toBe("Avalon");
    expect(w.running).toBe(false);
    expect(w.anchorMs).toBeNull();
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

  it("switchWorld switches without pausing either world (§4.1.4)", () => {
    const { store, clock } = makeStore();
    const res = store.addWorld("Avalon");
    const avalonId = res.ok ? res.id : "";
    const tumbleId = store.activeWorld().id;

    store.play(); // Tumblewick runs
    store.switchWorld(avalonId);
    expect(store.activeWorld().id).toBe(avalonId);
    expect(store.running()).toBe(false); // Avalon has its own paused clock

    const tumble = store.worlds().find(w => w.id === tumbleId)!;

    expect(tumble.running).toBe(true); // still flowing in the background
    clock.t += 30_000;
    expect(secOf(tumble, clock.t)).toBe(DEMO_SEC + 30);

    store.switchWorld(tumbleId);
    expect(store.running()).toBe(true);
    expect(store.currentSec()).toBe(DEMO_SEC + 30);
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
    const shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;

    expect(shape.v).toBe(1);
    expect(shape.worlds).toHaveLength(1);
  });

  it("mutations schedule a trailing throttled save (~1 s)", () => {
    vi.useFakeTimers();
    const { store, storage } = makeStore();

    store.addWorld("Avalon");
    // The first-run seed save exists, but the mutation hasn't been flushed yet.
    let shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;

    expect(shape.worlds).toHaveLength(1); // not yet
    vi.advanceTimersByTime(1_000);
    shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;
    expect(shape.v).toBe(1);
    expect(shape.worlds).toHaveLength(2);
  });

  it("coalesces a burst of mutations into one trailing save", () => {
    vi.useFakeTimers();
    const { store, storage } = makeStore();

    store.addWorld("Avalon");
    store.setSetting("showStars", false);
    store.setConsent("accepted");
    vi.advanceTimersByTime(1_000);
    const shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;

    expect(shape.worlds).toHaveLength(2);
    expect(shape.settings.showStars).toBe(false);
    expect(shape.consent).toBe("accepted");
  });

  it("persistNow saves immediately", () => {
    const { store, storage, clock } = makeStore();

    store.play();
    clock.t += 5_000;
    store.persistNow();
    const shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;

    expect(shape.worlds[0].sec).toBe(DEMO_SEC + 5); // folded at save time
  });

  it("a new store picks up where the previous one left off", () => {
    const { store, storage, clock } = makeStore();

    store.play();
    clock.t += 5_000;
    store.setSetting("timeFormat", "12h");
    store.persistNow();

    clock.t += 60_000;
    const store2 = newStore({ storage, now: () => clock.t });

    expect(store2.running()).toBe(true);
    expect(store2.currentSec()).toBe(DEMO_SEC + 5); // saved moment; the closed 60 s don't count
    expect(store2.settings.timeFormat).toBe("12h");
  });
});

describe("dispose", () => {
  it("cancels a pending trailing persist", () => {
    vi.useFakeTimers();
    const clock = { t: 1_000_000 };
    const storage = memStorage();
    const setItem = vi.spyOn(storage, "setItem");
    const store = createAppStore({ storage, now: () => clock.t });

    store.stepTime(60); // checkpoints immediately and schedules a trailing save ~1 s later
    store.dispose();
    setItem.mockClear(); // only writes after dispose matter here
    vi.advanceTimersByTime(2000);
    expect(setItem).not.toHaveBeenCalled();
  });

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
    const { store, storage, clock } = makeStore();

    store.setDialogEvent({ trackId: "t1", startSec: 0, id: "e1" });
    store.persistNow();

    const reloaded = newStore({ storage, now: () => clock.t });

    expect(reloaded.dialogEvent()).toBeNull();
  });
});
