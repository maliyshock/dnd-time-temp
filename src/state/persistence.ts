// localStorage schema v1 (spec §4.8) + first-run demo seed (spec §5).
// Storage is injected (StorageLike) so all of this is unit-testable.

import {
  DEFAULT_SETTINGS,
  type Consent,
  type EventColor,
  type PersistShapeV1,
  type PersistedWorld,
  type Settings,
  type TimeElement,
  type Track,
  type TrackIcon,
  type World,
} from "./types";
import { secOf } from "./timeEngine";
import { SEC_PER_HOUR, fromParts } from "../lib/calendar";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORE_KEY = "dnd-time:v1";

/** Live (in-memory) app state subset that gets persisted. */
export interface Snapshot {
  activeWorldId: string;
  worlds: World[];
  settings: Settings;
  consent: Consent;
}

let uidCounter = 0;

/** Unique id; crypto.randomUUID when available, time+counter fallback. */
export function uid(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
  uidCounter += 1;
  return `id-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ------------------------------- demo seed ------------------------------- */

const DEFAULT_TRACK_DEFS: ReadonlyArray<{ name: string; icon: TrackIcon }> = [
  { name: "Travel & Exploration", icon: "compass" },
  { name: "Quests & Objectives", icon: "scroll" },
  { name: "Threats & Encounters", icon: "swords" },
  { name: "Birthdays", icon: "cake" },
];

/** The 4 default tracks (fresh ids each call) — used by the demo seed and new worlds. */
export function defaultTracks(): Track[] {
  return DEFAULT_TRACK_DEFS.map((trackDef) => ({ id: uid(), name: trackDef.name, icon: trackDef.icon }));
}

// Demo events from design/project/final-scenes.jsx:11-19 (hours from day
// start; durations converted to seconds, 0.05 h → 180 s).
const DEMO_EVENTS: ReadonlyArray<{
  track: number;
  startH: number;
  durSec: number;
  title: string;
  color: EventColor;
  description: string;
}> = [
  {
    track: 0,
    startH: 8,
    durSec: 5 * SEC_PER_HOUR,
    title: "Road to Phandalin",
    color: "blue",
    description: "The long road south — dust, milestones and one suspicious toll bridge.",
  },
  { track: 0, startH: 15.5, durSec: SEC_PER_HOUR, title: "River crossing", color: "mint", description: "" },
  {
    track: 1,
    startH: 10,
    durSec: SEC_PER_HOUR,
    title: "Meet the mayor",
    color: "yellow",
    description: "Harbin Wester expects the party at the townmaster's hall.",
  },
  { track: 1, startH: 17, durSec: 1800, title: "Deliver the letter", color: "green", description: "" },
  {
    track: 2,
    startH: 12.25,
    durSec: 2700,
    title: "Goblin ambush",
    color: "tomato",
    description:
      "Rolling boulders block the road. Three goblins on the ridge, one hiding under the bridge with a horn.",
  },
  { track: 2, startH: 22, durSec: 2 * SEC_PER_HOUR, title: "Night raid", color: "grape", description: "" },
  { track: 3, startH: 9, durSec: 180, title: "Eldon's nameday", color: "sky", description: "" },
];

/** First-run demo state: running Tumblewick from 14 Jan 1245, 11:42:07. */
export function seedDemo(nowMs: number = Date.now()): Snapshot {
  const tracks = defaultTracks();
  const dayBase = fromParts({ year: 1245, month: 0, day: 14, hour: 0, minute: 0, second: 0 });
  const events: TimeElement[] = DEMO_EVENTS.map((eventDef) => ({
    id: uid(),
    trackId: tracks[eventDef.track].id,
    title: eventDef.title,
    description: eventDef.description,
    startSec: dayBase + Math.round(eventDef.startH * SEC_PER_HOUR),
    durSec: eventDef.durSec,
    color: eventDef.color,
  }));
  const world: World = {
    id: uid(),
    name: "Tumblewick",
    sec: fromParts({ year: 1245, month: 0, day: 14, hour: 11, minute: 42, second: 7 }),
    running: true,
    anchorMs: nowMs,
    tracks,
    events,
  };
  return {
    activeWorldId: world.id,
    worlds: [world],
    settings: { ...DEFAULT_SETTINGS },
    consent: null,
  };
}

/* ------------------------------ validation ------------------------------- */

function isFiniteNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPersistedWorld(value: unknown): value is PersistedWorld {
  if (typeof value !== "object" || value == null) return false;
  const world = value as Record<string, unknown>;
  return (
    typeof world.id === "string" &&
    world.id.length > 0 &&
    typeof world.name === "string" &&
    isFiniteNum(world.sec) &&
    typeof world.running === "boolean" &&
    isFiniteNum(world.savedAtMs) &&
    Array.isArray(world.tracks) &&
    Array.isArray(world.events)
  );
}

function isPersistShapeV1(value: unknown): value is PersistShapeV1 {
  if (typeof value !== "object" || value == null) return false;
  const shape = value as Record<string, unknown>;
  return (
    shape.v === 1 &&
    typeof shape.activeWorldId === "string" &&
    Array.isArray(shape.worlds) &&
    shape.worlds.length > 0 &&
    shape.worlds.every(isPersistedWorld) &&
    typeof shape.settings === "object" &&
    shape.settings != null &&
    (shape.consent === "accepted" || shape.consent === "declined" || shape.consent === null)
  );
}

/** Keep valid persisted values, fill the rest from defaults (forward-compat). */
function sanitizeSettings(value: unknown): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };
  if (typeof value === "object" && value != null) {
    const raw = value as Record<string, unknown>;
    if (raw.timeFormat === "12h" || raw.timeFormat === "24h") settings.timeFormat = raw.timeFormat;
    if (typeof raw.showSun === "boolean") settings.showSun = raw.showSun;
    if (typeof raw.showStars === "boolean") settings.showStars = raw.showStars;
    if (typeof raw.cursorShowsDate === "boolean") settings.cursorShowsDate = raw.cursorShowsDate;
    if (raw.trackLabelMode === "full" || raw.trackLabelMode === "icon" || raw.trackLabelMode === "hidden")
      settings.trackLabelMode = raw.trackLabelMode;
  }
  return settings;
}

/* ------------------------------- load/save ------------------------------- */

/**
 * Re-hydrate a persisted world. Pause is never restored — time always runs on
 * load. A world saved running catches up the elapsed real time (§4.1.5); a world
 * saved paused resumes from its exact saved moment (no jump over the closed gap).
 */
function restoreWorld(persisted: PersistedWorld, nowMs: number): World {
  const sec = persisted.running ? persisted.sec + (nowMs - persisted.savedAtMs) / 1000 : persisted.sec;
  return {
    id: persisted.id,
    name: persisted.name,
    sec: Math.max(0, sec),
    running: true,
    anchorMs: nowMs,
    tracks: persisted.tracks,
    events: persisted.events,
  };
}

/** Load the snapshot from storage; missing or corrupt data falls back to the demo seed. */
export function load(storage: StorageLike, nowMs: number): Snapshot {
  let parsed: unknown;
  try {
    const raw = storage.getItem(STORE_KEY);
    if (raw == null) return seedDemo(nowMs);
    parsed = JSON.parse(raw);
  } catch {
    return seedDemo(nowMs);
  }
  if (!isPersistShapeV1(parsed)) return seedDemo(nowMs);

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
