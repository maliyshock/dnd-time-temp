import type { Consent, LastActiveClock, PersistShapeV1, PersistedWorld, Settings, World } from "../types";
import { secOf } from "../timeEngine";
import { isPersistShapeV1 } from "./utils/isPersistShapeV1";
import { restoreWorld } from "./utils/restoreWorld";
import { sanitizeSettings } from "./utils/sanitizeSettings";
import { seedDemo } from "./utils/seedDemo";

export { seedDemo } from "./utils/seedDemo";
export { defaultTracks } from "./utils/defaultTracks";
export { ERA_YEAR } from "./constants";

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export const STORE_KEY = "dnd-time:v1";
export const CLOCK_KEY = "dnd-time:v1:clock";

/** Live (in-memory) app state subset that gets persisted. */
export type Snapshot = {
  activeWorldId: string;
  worlds: World[];
  settings: Settings;
  consent: Consent;
};

/** Load the snapshot from storage; missing or corrupt data falls back to the demo seed. */
export function load(storage: StorageLike, nowMs: number): Snapshot {
  try {
    const raw = storage.getItem(STORE_KEY);

    if (raw == null) return seedDemo(nowMs);
    const parsed: unknown = JSON.parse(raw);

    if (!isPersistShapeV1(parsed) || parsed.worlds.length === 0) return seedDemo(nowMs);

    const restored = parsed.worlds.map(persisted => restoreWorld(persisted, nowMs));
    const clock = loadClock(storage);
    const checkpoint = clock != null && restored.some(world => world.id === clock.lastActiveWorldId) ? clock : null;

    if (clock != null && checkpoint == null) {
      console.error("dnd-time: last-active clock checkpoint points at an unknown world:", clock.lastActiveWorldId);
    }

    const worlds = checkpoint
      ? restored.map(world => (world.id === checkpoint.lastActiveWorldId ? { ...world, sec: Math.max(0, checkpoint.lastActiveTime) } : world))
      : restored;
    const activeWorldId = checkpoint?.lastActiveWorldId ?? (worlds.some(world => world.id === parsed.activeWorldId) ? parsed.activeWorldId : worlds[0].id);

    return {
      activeWorldId,
      worlds,
      settings: sanitizeSettings(parsed.settings),
      consent: parsed.consent,
    };
  } catch {
    return seedDemo(nowMs);
  }
}

type SaveArgs = { storage: StorageLike; snapshot: Snapshot; nowMs: number };

/** Serialize the snapshot: each world's clock folded to `nowMs`. Refreshes the clock checkpoint too. */
export function save({ storage, snapshot, nowMs }: SaveArgs): void {
  const worlds: PersistedWorld[] = snapshot.worlds.map(world => ({
    id: world.id,
    name: world.name,
    sec: secOf(world, nowMs),
    tracks: world.tracks,
    events: world.events,
  }));
  const shape: PersistShapeV1 = {
    v: 1,
    activeWorldId: snapshot.activeWorldId,
    worlds,
    settings: snapshot.settings,
    consent: snapshot.consent,
  };

  try {
    storage.setItem(STORE_KEY, JSON.stringify(shape));
  } catch {
    // Quota / privacy-mode failures are non-fatal: the app keeps running in memory.
  }

  const activeWorld = worlds.find(world => world.id === snapshot.activeWorldId);

  if (activeWorld) {
    saveClock(storage, { lastActiveWorldId: activeWorld.id, lastActiveTime: activeWorld.sec });
  }
}

/** Fast-path write of the active world's clock alone — the full snapshot stays untouched. */
export function saveClock(storage: StorageLike, clock: LastActiveClock): void {
  try {
    storage.setItem(CLOCK_KEY, JSON.stringify(clock));
  } catch {
    // Quota / privacy-mode failures are non-fatal: the app keeps running in memory.
  }
}

function loadClock(storage: StorageLike): LastActiveClock | null {
  let raw: string | null = null;

  try {
    raw = storage.getItem(CLOCK_KEY);
    const parsed: unknown = JSON.parse(raw ?? "null");

    if (
      typeof parsed === "object" &&
      parsed != null &&
      "lastActiveWorldId" in parsed &&
      typeof parsed.lastActiveWorldId === "string" &&
      "lastActiveTime" in parsed &&
      typeof parsed.lastActiveTime === "number" &&
      Number.isFinite(parsed.lastActiveTime)
    ) {
      return { lastActiveWorldId: parsed.lastActiveWorldId, lastActiveTime: parsed.lastActiveTime };
    }
  } catch {
    // invalid JSON is reported below like any other broken checkpoint
  }

  console.error("dnd-time: last-active clock checkpoint is missing or broken:", raw);

  return null;
}
