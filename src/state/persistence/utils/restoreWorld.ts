import type { PersistedWorld, World } from "../../types";

export function restoreWorld(persisted: PersistedWorld, nowMs: number): World {
  const sec = persisted.running ? persisted.sec + (nowMs - persisted.savedAtMs) / 1000 : persisted.sec;

  
return {
    id: persisted.id,
    name: persisted.name,
    sec: Math.max(0, sec),
    running: true, // pause is never restored — time always runs on load
    anchorMs: nowMs,
    tracks: persisted.tracks,
    events: persisted.events,
  };
}
