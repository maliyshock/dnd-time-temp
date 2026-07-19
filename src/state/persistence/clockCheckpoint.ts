import type { LastActiveClock } from "../types";
import type { StorageLike } from "./appStorage";

export const CLOCK_KEY = "dnd-time:v1:clock";

/** Fast-path write of the active clock alone — the full snapshot stays untouched. */
export function saveClock(storage: StorageLike, clock: LastActiveClock): void {
  try {
    storage.setItem(CLOCK_KEY, JSON.stringify(clock));
  } catch {
    // Quota / privacy-mode failures are non-fatal: the app keeps running in memory.
  }
}

export function loadClock(storage: StorageLike): LastActiveClock | null {
  let raw: string | null = null;

  try {
    raw = storage.getItem(CLOCK_KEY);
    if (raw == null) return null;
    const parsed: unknown = JSON.parse(raw);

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

  console.error("dnd-time: last-active clock checkpoint is broken:", raw);

  return null;
}
