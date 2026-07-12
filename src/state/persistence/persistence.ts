import type { Consent, PersistShapeV1, PersistedWorld, Settings, World } from "../types";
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

    const worlds = parsed.worlds.map((persisted) => restoreWorld(persisted, nowMs));
    const activeWorldId = worlds.some((world) => world.id === parsed.activeWorldId)
      ? parsed.activeWorldId
      : worlds[0].id;

    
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

/** Serialize the snapshot: each world's clock folded to `nowMs`, `running` preserved. */
export function save(storage: StorageLike, snapshot: Snapshot, nowMs: number): void {
  const worlds: PersistedWorld[] = snapshot.worlds.map((world) => ({
    id: world.id,
    name: world.name,
    sec: secOf(world, nowMs),
    running: world.running,
    tracks: world.tracks,
    events: world.events,
    savedAtMs: nowMs,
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
}
