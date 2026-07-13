// Shared domain contract for DND Time. See docs/superpowers/plans/2026-06-11-dnd-time.md.

export type EventColor =
  | "sky"
  | "blue"
  | "deep-ocean"
  | "blueberry"
  | "grape"
  | "purple"
  | "fuchsia"
  | "tomato"
  | "cream"
  | "yellow"
  | "green"
  | "mint"
  | "gray";

export type TrackIcon = "compass" | "scroll" | "swords" | "cake" | "globe" | "calendar";

export type Track = {
  id: string;
  name: string;
  icon: TrackIcon | null;
};

export type TimeElement = {
  id: string;
  trackId: string;
  /** Required, non-empty. */
  title: string;
  /** "" allowed. Shown in the hover tooltip when non-empty. */
  description: string;
  /** Absolute game seconds, >= 0. */
  startSec: number;
  /** Integer >= 1. */
  durSec: number;
  color: EventColor;
};

export type World = {
  id: string;
  /** Unique (case-insensitive), non-empty. */
  name: string;
  /** Game seconds at the anchor/pause moment, >= 0. */
  sec: number;
  running: boolean;
  /** Wall-clock ms when `sec` was anchored; null ⇔ paused. */
  anchorMs: number | null;
  tracks: Track[];
  events: TimeElement[];
};

export type TimeFormat = "12h" | "24h";
export type TrackLabelMode = "full" | "icon" | "hidden";

export type Settings = {
  timeFormat: TimeFormat;
  showSun: boolean;
  showStars: boolean;
  /** Whether the now-cursor chip also shows the date. */
  cursorShowsDate: boolean;
  trackLabelMode: TrackLabelMode;
};

export const DEFAULT_SETTINGS: Settings = {
  timeFormat: "24h",
  showSun: true,
  showStars: true,
  cursorShowsDate: false,
  trackLabelMode: "full",
};

export type Consent = "accepted" | "declined" | null;

export type PersistedWorld = Omit<World, "anchorMs" | "running">;

/** Fast-path checkpoint of the active world's clock, written every second. */
export type LastActiveClock = {
  lastActiveWorldId: string;
  lastActiveTime: number;
};

export type PersistShapeV1 = {
  v: 1;
  activeWorldId: string;
  worlds: PersistedWorld[];
  settings: Settings;
  consent: Consent;
};

export type Toast = {
  id: number;
  message: string;
};
