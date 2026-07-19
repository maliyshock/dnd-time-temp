import type { World } from "../../types";

export function restoreWorld(persisted: World): World {
  return { ...persisted, sec: Math.max(0, persisted.sec) };
}
