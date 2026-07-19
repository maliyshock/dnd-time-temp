import type { Consent, PersistShapeV1, Settings, World } from "../types";
import type { StorageLike } from "./appStorage";
import { isPersistShapeV1 } from "./utils/isPersistShapeV1";
import { restoreWorld } from "./utils/restoreWorld";
import { sanitizeSettings } from "./utils/sanitizeSettings";
import { seedDemo } from "./utils/seedDemo";

export { seedDemo } from "./utils/seedDemo";
export { defaultTracks } from "./utils/defaultTracks";
export { ERA_YEAR } from "./constants";
export type { StorageLike } from "./appStorage";

export const STORE_KEY = "dnd-time:v1";

/** Live (in-memory) app state subset that gets persisted. */
export type Snapshot = {
  activeWorldId: string;
  worlds: World[];
  settings: Settings;
  consent: Consent;
};

/** Load the snapshot from storage; missing or corrupt data falls back to the demo seed. */
export function load(storage: StorageLike): Snapshot {
  try {
    const raw = storage.getItem(STORE_KEY);

    if (raw == null) return seedDemo();
    const parsed: unknown = JSON.parse(raw);

    if (!isPersistShapeV1(parsed) || parsed.worlds.length === 0) return seedDemo();

    const worlds = parsed.worlds.map(restoreWorld);
    const activeWorldId = worlds.some(world => world.id === parsed.activeWorldId) ? parsed.activeWorldId : worlds[0].id;

    return {
      activeWorldId,
      worlds,
      settings: sanitizeSettings(parsed.settings),
      consent: parsed.consent,
    };
  } catch {
    return seedDemo();
  }
}

type SaveArgs = { storage: StorageLike; snapshot: Snapshot };

export function save({ storage, snapshot }: SaveArgs): void {
  const shape: PersistShapeV1 = { v: 1, ...snapshot };

  try {
    storage.setItem(STORE_KEY, JSON.stringify(shape));
  } catch {
    // Quota / privacy-mode failures are non-fatal: the app keeps running in memory.
  }
}
