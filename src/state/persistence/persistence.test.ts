import { describe, it, expect } from "vitest";
import { STORE_KEY, seedDemo, load, save, ERA_YEAR, type StorageLike, type Snapshot } from "./persistence";
import { DAY, HOUR, MINUTE, YEAR } from "../../constants/time";
import { DEFAULT_SETTINGS, type PersistShapeV1, type World } from "../types";

function memStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));

  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

// 14 Jan (day index 13), Year 1245.
const DAY_BASE = ERA_YEAR * YEAR + 13 * DAY;
const DEMO_SEC = DAY_BASE + 11 * HOUR + 42 * MINUTE + 7;

describe("seedDemo", () => {
  it("creates the Tumblewick world at 14 January 1245, 11:42:07", () => {
    const snap = seedDemo();

    expect(snap.worlds).toHaveLength(1);
    const w = snap.worlds[0];

    expect(w.name).toBe("Tumblewick");
    expect(w.sec).toBe(DEMO_SEC);
    expect(snap.activeWorldId).toBe(w.id);
    expect(snap.settings).toEqual(DEFAULT_SETTINGS);
    expect(snap.consent).toBeNull();
  });

  it("creates the 4 demo tracks in order with icons", () => {
    const w = seedDemo().worlds[0];

    expect(w.tracks.map(t => [t.name, t.icon])).toEqual([
      ["Travel & Exploration", "compass"],
      ["Quests & Objectives", "scroll"],
      ["Threats & Encounters", "swords"],
      ["Birthdays", "cake"],
    ]);
    expect(new Set(w.tracks.map(t => t.id)).size).toBe(4);
  });

  it("creates the 7 demo events mapped onto the demo day", () => {
    const w = seedDemo().worlds[0];

    expect(w.events).toHaveLength(7);
    expect(new Set(w.events.map(e => e.id)).size).toBe(7);

    const byTitle = new Map(w.events.map(e => [e.title, e]));
    const expectEvent = (title: string, trackIdx: number, startHours: number, durSec: number, color: string) => {
      const e = byTitle.get(title);

      expect(e, title).toBeDefined();
      expect(e!.trackId).toBe(w.tracks[trackIdx].id);
      expect(e!.startSec).toBe(DAY_BASE + startHours * HOUR);
      expect(e!.durSec).toBe(durSec);
      expect(e!.color).toBe(color);
    };

    expectEvent("Road to Phandalin", 0, 8, 5 * 3600, "blue");
    expectEvent("River crossing", 0, 15.5, 3600, "mint");
    expectEvent("Meet the mayor", 1, 10, 3600, "yellow");
    expectEvent("Deliver the letter", 1, 17, 1800, "green");
    expectEvent("Goblin ambush", 2, 12.25, 2700, "tomato");
    expectEvent("Night raid", 2, 22, 7200, "grape");
    expectEvent("Eldon's nameday", 3, 9, 180, "sky");
  });

  it("gives a few events descriptions, the rest empty strings", () => {
    const w = seedDemo().worlds[0];
    const byTitle = new Map(w.events.map(e => [e.title, e]));

    expect(byTitle.get("Road to Phandalin")!.description).toBe("The long road south — dust, milestones and one suspicious toll bridge.");
    expect(byTitle.get("Meet the mayor")!.description).toBe("Harbin Wester expects the party at the townmaster's hall.");
    expect(byTitle.get("Goblin ambush")!.description).toBe(
      "Rolling boulders block the road. Three goblins on the ridge, one hiding under the bridge with a horn.",
    );
    expect(byTitle.get("River crossing")!.description).toBe("");
    expect(byTitle.get("Deliver the letter")!.description).toBe("");
    expect(byTitle.get("Night raid")!.description).toBe("");
    expect(byTitle.get("Eldon's nameday")!.description).toBe("");
  });

  it("generates fresh ids on every call", () => {
    const a = seedDemo();
    const b = seedDemo();

    expect(a.worlds[0].id).not.toBe(b.worlds[0].id);
    expect(a.worlds[0].tracks[0].id).not.toBe(b.worlds[0].tracks[0].id);
  });
});

function makeShape(over: Partial<PersistShapeV1> = {}): PersistShapeV1 {
  return {
    v: 1,
    activeWorldId: "w-run",
    worlds: [
      {
        id: "w-run",
        name: "Runner",
        sec: 1000,
        tracks: [],
        events: [],
      },
      {
        id: "w-pause",
        name: "Sleeper",
        sec: 2000,
        tracks: [],
        events: [],
      },
    ],
    settings: { ...DEFAULT_SETTINGS },
    consent: "accepted",
    ...over,
  };
}

describe("load", () => {
  it("seeds the demo when storage is empty", () => {
    const snap = load(memStorage());

    expect(snap.worlds[0].name).toBe("Tumblewick");
    expect(snap.consent).toBeNull();
  });

  it("seeds the demo on corrupt JSON", () => {
    const snap = load(memStorage({ [STORE_KEY]: "{definitely not json" }));

    expect(snap.worlds[0].name).toBe("Tumblewick");
  });

  it("seeds the demo on unknown version", () => {
    const shape = { ...makeShape(), v: 2 };
    const snap = load(memStorage({ [STORE_KEY]: JSON.stringify(shape) }));

    expect(snap.worlds[0].name).toBe("Tumblewick");
  });

  it("seeds the demo when worlds is missing, not an array, or empty", () => {
    for (const worlds of [undefined, "nope", []]) {
      const raw = JSON.stringify({ ...makeShape(), worlds });
      const snap = load(memStorage({ [STORE_KEY]: raw }));

      expect(snap.worlds[0].name).toBe("Tumblewick");
    }
  });

  it("restores every world at exactly its saved sec", () => {
    const raw = JSON.stringify(makeShape());
    const snap = load(memStorage({ [STORE_KEY]: raw }));

    for (const [id, sec] of [
      ["w-run", 1000],
      ["w-pause", 2000],
    ] as const) {
      expect(snap.worlds.find(candidate => candidate.id === id)!.sec).toBe(sec);
    }
  });

  it("ignores legacy running/anchorMs fields — no catch-up over the closed gap", () => {
    const shape = makeShape();

    Object.assign(shape.worlds[0], { running: true, anchorMs: 50_000 });
    const snap = load(memStorage({ [STORE_KEY]: JSON.stringify(shape) }));

    expect(snap.worlds.find(w => w.id === "w-run")!.sec).toBe(1000);
  });

  it("clamps a negative persisted sec at zero", () => {
    const shape = makeShape();

    shape.worlds[1].sec = -10;
    const snap = load(memStorage({ [STORE_KEY]: JSON.stringify(shape) }));

    expect(snap.worlds.find(w => w.id === "w-pause")!.sec).toBe(0);
  });

  it("falls back to the first world when activeWorldId is unknown", () => {
    const shape = makeShape({ activeWorldId: "ghost" });
    const snap = load(memStorage({ [STORE_KEY]: JSON.stringify(shape) }));

    expect(snap.activeWorldId).toBe("w-run");
  });

  it("fills missing settings keys with defaults and keeps valid ones", () => {
    const shape = makeShape({ settings: { timeFormat: "12h" } as never });
    const snap = load(memStorage({ [STORE_KEY]: JSON.stringify(shape) }));

    expect(snap.settings).toEqual({ ...DEFAULT_SETTINGS, timeFormat: "12h" });
  });
});

describe("save", () => {
  const worlds: World[] = [
    {
      id: "w-run",
      name: "Runner",
      sec: 1000,
      tracks: [{ id: "t1", name: "Track", icon: null }],
      events: [],
    },
    {
      id: "w-pause",
      name: "Sleeper",
      sec: 2000,
      tracks: [],
      events: [],
    },
  ];
  const snap: Snapshot = {
    activeWorldId: "w-pause",
    worlds,
    settings: { ...DEFAULT_SETTINGS, showSun: false },
    consent: "declined",
  };

  it("serializes v1 under STORE_KEY with each world's sec as stored", () => {
    const storage = memStorage();

    save({ storage, snapshot: snap });
    const shape = JSON.parse(storage.data.get(STORE_KEY)!) as PersistShapeV1;

    expect(shape.v).toBe(1);
    expect(shape.activeWorldId).toBe("w-pause");
    expect(shape.consent).toBe("declined");
    expect(shape.settings.showSun).toBe(false);

    const runner = shape.worlds.find(w => w.id === "w-run")!;

    expect(runner.sec).toBe(1000);
    expect(runner.tracks).toEqual([{ id: "t1", name: "Track", icon: null }]);
    expect(shape.worlds.find(w => w.id === "w-pause")!.sec).toBe(2000);
  });

  it("round-trips through load", () => {
    const storage = memStorage();

    save({ storage, snapshot: snap });
    const back = load(storage);

    expect(back.activeWorldId).toBe("w-pause");
    expect(back.consent).toBe("declined");
    expect(back.settings).toEqual({ ...DEFAULT_SETTINGS, showSun: false });
    expect(back.worlds.find(w => w.id === "w-run")!.sec).toBe(1000);
    expect(back.worlds.find(w => w.id === "w-pause")!.sec).toBe(2000);
  });

  it("swallows storage errors (quota, privacy mode)", () => {
    const broken: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(() => save({ storage: broken, snapshot: snap })).not.toThrow();
  });
});
