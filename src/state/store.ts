// App store factory: worlds CRUD + rules (§4.2), time control (§4.1),
// settings, consent, toasts, auto-persist (§4.8). The app singleton is
// created by the integrator in App.tsx via `createAppStore()`.

import { createRoot } from "solid-js";
import { createStore } from "solid-js/store";
import type { Consent, Settings, TimeElement, Toast, Track, World } from "./types";
import { atTime, paused, played, secOf, stepped } from "./timeEngine";
import {
  defaultTracks,
  load,
  save,
  uid,
  STORE_KEY,
  type Snapshot,
  type StorageLike,
} from "./persistence";
import { fromParts } from "../lib/calendar";

export { secOf } from "./timeEngine";

const ERR_EMPTY_NAME = "World name can't be empty.";
const ERR_DUPLICATE_NAME = "A world with this name already exists.";

const SAVE_THROTTLE_MS = 1000;
const TOAST_DISMISS_MS = 3500;

export interface AppStore {
  worlds(): World[];
  activeWorld(): World;
  running(): boolean;
  /** Pure: active world's game seconds at an explicit wall-clock instant. */
  currentSecAt(nowMs: number): number;
  /** Active world's game seconds "now". NOT reactive to the passage of time —
   * UI time reactivity comes from the ticker's nowMs + currentSecAt. */
  currentSec(): number;
  play(): void;
  pause(): void;
  toggleRunning(): void;
  stepTime(deltaSec: number): void;
  setTime(sec: number): void;
  addWorld(name: string): { ok: true; id: string } | { ok: false; error: string };
  renameWorld(id: string, name: string): { ok: true } | { ok: false; error: string };
  /** False (and no change) when `id` is the last world (§4.2) or unknown. */
  deleteWorld(id: string): boolean;
  switchWorld(id: string): void;
  upsertEvent(e: TimeElement): void;
  deleteEvent(id: string): void;
  /** Add or update a track; trims the name, ignores empty names. */
  upsertTrack(t: Track): void;
  /** Removes the track AND its events. False if last track or unknown id. */
  deleteTrack(id: string): boolean;
  /** Reactive store proxy. */
  settings: Settings;
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void;
  consent(): Consent;
  setConsent(c: Exclude<Consent, null>): void;
  toasts(): Toast[];
  pushToast(message: string): void;
  dismissToast(id: number): void;
  persistNow(): void;
  dispose(): void;
}

function memoryStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v);
    },
  };
}

function defaultStorage(): StorageLike {
  try {
    if (globalThis.localStorage) return globalThis.localStorage;
  } catch {
    // Access to localStorage can throw in locked-down contexts.
  }
  return memoryStorage();
}

export function createAppStore(opts: { storage?: StorageLike; now?: () => number } = {}): AppStore {
  const now = opts.now ?? Date.now;
  const storage = opts.storage ?? defaultStorage();

  return createRoot((dispose) => {
    const initial = load(storage, now());
    const [state, setState] = createStore({
      activeWorldId: initial.activeWorldId,
      worlds: initial.worlds,
      settings: initial.settings,
      consent: initial.consent,
      toasts: [] as Toast[],
    });

    /* ----------------------------- persistence ----------------------------- */

    let saveTimer: ReturnType<typeof setTimeout> | null = null;
    const snapshot = (): Snapshot => ({
      activeWorldId: state.activeWorldId,
      worlds: state.worlds,
      settings: state.settings,
      consent: state.consent,
    });

    const persistNow = (): void => {
      if (saveTimer != null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      save(storage, snapshot(), now());
    };

    /** Trailing throttle: a burst of mutations becomes one save ~1 s later. */
    const schedulePersist = (): void => {
      if (saveTimer != null) return;
      saveTimer = setTimeout(() => {
        saveTimer = null;
        save(storage, snapshot(), now());
      }, SAVE_THROTTLE_MS);
    };

    // First run: nothing stored yet — persist the seeded state right away so
    // a visit with no interactions still keeps its demo world (§4.8).
    if (storage.getItem(STORE_KEY) == null) persistNow();

    /* ------------------------------- helpers ------------------------------- */

    const activeWorld = (): World =>
      state.worlds.find((w) => w.id === state.activeWorldId) ?? state.worlds[0];

    /** All time mutations go through the pure engine functions. */
    const mutateActive = (fn: (w: World) => World): void => {
      const id = state.activeWorldId;
      setState("worlds", (ws) => ws.map((w) => (w.id === id ? fn(w) : w)));
      schedulePersist();
    };

    const nameError = (name: string, excludeId?: string): string | null => {
      const trimmed = name.trim();
      if (trimmed === "") return ERR_EMPTY_NAME;
      const lower = trimmed.toLowerCase();
      const clash = state.worlds.some(
        (w) => w.id !== excludeId && w.name.trim().toLowerCase() === lower,
      );
      return clash ? ERR_DUPLICATE_NAME : null;
    };

    /* -------------------------------- toasts ------------------------------- */

    let nextToastId = 1;
    const toastTimers = new Map<number, ReturnType<typeof setTimeout>>();
    const dismissToast = (id: number): void => {
      const timer = toastTimers.get(id);
      if (timer != null) {
        clearTimeout(timer);
        toastTimers.delete(id);
      }
      setState("toasts", (ts) => ts.filter((t) => t.id !== id));
    };
    const pushToast = (message: string): void => {
      const toast: Toast = { id: nextToastId++, message };
      setState("toasts", (ts) => [...ts, toast]);
      toastTimers.set(
        toast.id,
        setTimeout(() => dismissToast(toast.id), TOAST_DISMISS_MS),
      );
    };

    /* --------------------------------- api --------------------------------- */

    const playImpl = (): void => {
      const t = now();
      mutateActive((w) => played(w, t));
    };
    const pauseImpl = (): void => {
      const t = now();
      mutateActive((w) => paused(w, t));
    };

    const store: AppStore = {
      worlds: () => state.worlds,
      activeWorld,
      running: () => activeWorld().running,
      currentSecAt: (nowMs) => secOf(activeWorld(), nowMs),
      currentSec: () => secOf(activeWorld(), now()),

      play: playImpl,
      pause: pauseImpl,
      toggleRunning: () => (activeWorld().running ? pauseImpl() : playImpl()),
      stepTime: (deltaSec) => {
        const t = now();
        mutateActive((w) => stepped(w, deltaSec, t));
      },
      setTime: (sec) => {
        const t = now();
        mutateActive((w) => atTime(w, sec, t));
      },

      addWorld: (name) => {
        const error = nameError(name);
        if (error) return { ok: false, error };
        const world: World = {
          id: uid(),
          name: name.trim(),
          // New worlds start paused at the default date: day start (§4.2).
          // Default start: beginning of a day in the product's flavor era
          // (user decision 2026-06-11; spec leaves the date unspecified).
          sec: fromParts({ year: 1245, month: 0, day: 1, hour: 0, minute: 0, second: 0 }),
          running: false,
          anchorMs: null,
          tracks: defaultTracks(),
          events: [],
        };
        setState("worlds", (ws) => [...ws, world]);
        schedulePersist();
        return { ok: true, id: world.id };
      },

      renameWorld: (id, name) => {
        const error = nameError(name, id);
        if (error) return { ok: false, error };
        const trimmed = name.trim();
        setState("worlds", (ws) => ws.map((w) => (w.id === id ? { ...w, name: trimmed } : w)));
        schedulePersist();
        return { ok: true };
      },

      deleteWorld: (id) => {
        if (state.worlds.length <= 1) return false; // the last world is protected (§4.2)
        if (!state.worlds.some((w) => w.id === id)) return false;
        setState("worlds", (ws) => ws.filter((w) => w.id !== id));
        if (state.activeWorldId === id) setState("activeWorldId", state.worlds[0].id);
        schedulePersist();
        return true;
      },

      // Does NOT pause either world: each keeps its own clock (§4.1.4).
      switchWorld: (id) => {
        if (!state.worlds.some((w) => w.id === id)) return;
        setState("activeWorldId", id);
        schedulePersist();
      },

      upsertEvent: (e) => {
        const ev: TimeElement = {
          ...e,
          startSec: Number.isFinite(e.startSec) ? Math.max(0, e.startSec) : 0,
          durSec: Number.isFinite(e.durSec) ? Math.max(1, Math.floor(e.durSec)) : 1,
        };
        mutateActive((w) => {
          const exists = w.events.some((x) => x.id === ev.id);
          const events = exists
            ? w.events.map((x) => (x.id === ev.id ? ev : x))
            : [...w.events, ev];
          return { ...w, events };
        });
      },

      deleteEvent: (id) => {
        mutateActive((w) => ({ ...w, events: w.events.filter((x) => x.id !== id) }));
      },

      upsertTrack: (t) => {
        const name = t.name.trim();
        if (name === "") return;
        const track: Track = { ...t, name };
        mutateActive((w) => {
          const exists = w.tracks.some((x) => x.id === track.id);
          const tracks = exists
            ? w.tracks.map((x) => (x.id === track.id ? track : x))
            : [...w.tracks, track];
          return { ...w, tracks };
        });
      },

      deleteTrack: (id) => {
        const w = state.worlds.find((x) => x.id === state.activeWorldId);
        if (!w || w.tracks.length <= 1 || !w.tracks.some((t) => t.id === id)) return false;
        mutateActive((x) => ({
          ...x,
          tracks: x.tracks.filter((t) => t.id !== id),
          events: x.events.filter((e) => e.trackId !== id),
        }));
        return true;
      },

      get settings() {
        return state.settings;
      },
      setSetting: (k, v) => {
        setState("settings", (s) => ({ ...s, [k]: v }));
        schedulePersist();
      },

      consent: () => state.consent,
      setConsent: (c) => {
        setState("consent", c);
        schedulePersist();
      },

      toasts: () => state.toasts,
      pushToast,
      dismissToast,

      persistNow,

      dispose: () => {
        for (const timer of toastTimers.values()) clearTimeout(timer);
        toastTimers.clear();
        if (saveTimer != null) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        dispose();
      },
    };

    return store;
  });
}
