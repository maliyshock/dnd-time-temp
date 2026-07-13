import type { PersistedWorld, World } from "../../types";

export function restoreWorld(persisted: PersistedWorld, nowMs: number): World {
  return {
    id: persisted.id,
    name: persisted.name,
    sec: Math.max(0, persisted.sec),
    running: true, // pause is never restored — time always runs on load
    anchorMs: nowMs,
    tracks: persisted.tracks,
    events: persisted.events,
  };
}
