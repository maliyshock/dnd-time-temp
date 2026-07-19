import { createRoot, createSignal } from "solid-js";
import { createStore } from "solid-js/store";
import type { Consent, Settings, TimeElement, Toast, Track, World } from "./types";
import { atTime, paused, played, secOf, stepped } from "./timeEngine";
import { defaultTracks, load, save, saveClock, ERA_YEAR, STORE_KEY, type Snapshot, type StorageLike } from "./persistence/persistence";
import { YEAR } from "../constants/time";
import { TOAST_AUTO_DISMISS_MS } from "../constants/toast";
import { uid } from "../utils/uid";
export { secOf } from "./timeEngine";

const ERR_EMPTY_NAME = "World name can't be empty.";
const ERR_DUPLICATE_NAME = "A world with this name already exists.";

const SAVE_THROTTLE_MS = 1000;
const CLOCK_AUTOSAVE_MS = 1000;

type NameErrorArgs = {
  name: string;
  excludeId?: string;
};

export type AppStore = {
  worlds(): World[];
  activeWorld(): World;
  running(): boolean; // TODO: isPlay

  currentSecAt(nowMs: number): number;
  currentSec(): number; // TODO: why do we need such duplication ?

  play(): void;
  pause(): void;
  toggleRunning(): void; // TODO: Why do we need 3 methods to switch time? Can we have just one?
  stepTime(deltaSec: number): void;
  setTime(sec: number): void;

  addWorld(name: string): { ok: true; id: string } | { ok: false; error: string };
  renameWorld(id: string, name: string): { ok: true } | { ok: false; error: string };
  deleteWorld(id: string): boolean;
  switchWorld(id: string): void;

  upsertEvent(event: TimeElement): void;
  deleteEvent(id: string): void;

  upsertTrack(track: Track): void;
  deleteTrack(id: string): boolean;

  dialogEvent(): { trackId: string; startSec: number; id?: string } | null;
  setDialogEvent(value: { trackId: string; startSec: number; id?: string } | null): void;
  editingTrackId(): string | null;
  setEditingTrackId(id: string | null): void;

  settings: Settings;
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void;

  consent(): Consent;
  setConsent(consent: Exclude<Consent, null>): void;

  toasts(): Toast[];
  pushToast(message: string): void;
  dismissToast(id: number): void;

  persistNow(): void;
  dispose(): void;
};

function memoryStorage(): StorageLike {
  const entries = new Map<string, string>();

  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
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

  return createRoot(dispose => {
    const initial = load(storage, now());
    const [state, setState] = createStore({
      activeWorldId: initial.activeWorldId,
      worlds: initial.worlds,
      settings: initial.settings,
      consent: initial.consent,
      toasts: [] as Toast[],
    });

    const activeWorld = (): World => state.worlds.find(world => world.id === state.activeWorldId) ?? state.worlds[0];

    const [dialogEvent, setDialogEvent] = createSignal<{ trackId: string; startSec: number; id?: string } | null>(null);
    const [editingTrackId, setEditingTrackId] = createSignal<string | null>(null);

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

      save({ storage, snapshot: snapshot(), nowMs: now() });
    };

    /** Trailing throttle: a burst of mutations becomes one save ~1 s later. */
    const schedulePersist = (): void => {
      if (saveTimer != null) return;
      saveTimer = setTimeout(() => {
        saveTimer = null;
        save({ storage, snapshot: snapshot(), nowMs: now() });
      }, SAVE_THROTTLE_MS);
    };

    const checkpointClock = (): void => {
      const active = activeWorld();

      saveClock(storage, { lastActiveWorldId: active.id, lastActiveTime: secOf(active, now()) });
    };

    // Closing the tab must not lose the time ticked since the last mutation:
    // the active running clock is checkpointed every second (two fields, not
    // the full snapshot), and load resumes from the last checkpoint — time
    // never advances while the tab is closed.
    const autosaveTimer = setInterval(() => {
      if (activeWorld().running) checkpointClock();
    }, CLOCK_AUTOSAVE_MS);

    // First run: nothing stored yet — persist the seeded state right away so
    // a visit with no interactions still keeps its demo world.
    if (storage.getItem(STORE_KEY) == null) persistNow();

    /* ------------------------------- helpers ------------------------------- */

    /** All time mutations go through the pure engine functions. */
    const mutateActive = (update: (world: World) => World): void => {
      const id = state.activeWorldId;

      setState("worlds", worlds => worlds.map(world => (world.id === id ? update(world) : world)));
      checkpointClock();
      schedulePersist();
    };

    const nameError = ({ name, excludeId }: NameErrorArgs): string | null => {
      const trimmed = name.trim();

      if (trimmed === "") return ERR_EMPTY_NAME;
      const lower = trimmed.toLowerCase();
      const clash = state.worlds.some(world => world.id !== excludeId && world.name.trim().toLowerCase() === lower);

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

      setState("toasts", toasts => toasts.filter(toast => toast.id !== id));
    };

    const pushToast = (message: string): void => {
      const toast: Toast = { id: nextToastId++, message };

      setState("toasts", toasts => [...toasts, toast]);
      toastTimers.set(
        toast.id,
        setTimeout(() => dismissToast(toast.id), TOAST_AUTO_DISMISS_MS),
      );
    };

    /* --------------------------------- api --------------------------------- */

    const playImpl = (): void => {
      const nowMs = now();

      mutateActive(world => played(world, nowMs));
    };

    const pauseImpl = (): void => {
      const nowMs = now();

      mutateActive(world => paused(world, nowMs));
    };

    const store: AppStore = {
      worlds: () => state.worlds,
      activeWorld,
      running: () => activeWorld().running,
      currentSecAt: nowMs => secOf(activeWorld(), nowMs),
      currentSec: () => secOf(activeWorld(), now()),

      play: playImpl,
      pause: pauseImpl,
      toggleRunning: () => (activeWorld().running ? pauseImpl() : playImpl()),
      stepTime: deltaSec => {
        const nowMs = now();

        mutateActive(world => stepped({ world, deltaSec, nowMs }));
      },
      setTime: sec => {
        const nowMs = now();

        mutateActive(world => atTime({ world, sec, nowMs }));
      },

      addWorld: name => {
        const error = nameError({ name });

        if (error) return { ok: false, error };
        const world: World = {
          id: uid(),
          name: name.trim(),
          // New worlds start paused at the default date: day start.
          // Default start: beginning of a day in the product's flavor era
          // (user decision 2026-06-11; spec leaves the date unspecified).
          sec: ERA_YEAR * YEAR,
          running: false,
          anchorMs: null,
          tracks: defaultTracks(),
          events: [],
        };

        setState("worlds", worlds => [...worlds, world]);
        schedulePersist();

        return { ok: true, id: world.id };
      },

      renameWorld: (id, name) => {
        const error = nameError({ name, excludeId: id });

        if (error) return { ok: false, error };
        const trimmed = name.trim();

        setState("worlds", worlds => worlds.map(world => (world.id === id ? { ...world, name: trimmed } : world)));
        schedulePersist();

        return { ok: true };
      },

      deleteWorld: id => {
        if (state.worlds.length <= 1) return false; // the last world is protected
        if (!state.worlds.some(world => world.id === id)) return false;
        setState("worlds", worlds => worlds.filter(world => world.id !== id));
        if (state.activeWorldId === id) setState("activeWorldId", state.worlds[0].id);
        schedulePersist();

        return true;
      },

      // Does NOT pause either world: each keeps its own clock. Persists
      // immediately so the outgoing world's ticked time is folded into the
      // snapshot before the checkpoint starts tracking the new world.
      switchWorld: id => {
        if (!state.worlds.some(world => world.id === id)) return;
        setState("activeWorldId", id);
        persistNow();
      },

      upsertEvent: event => {
        const normalizedEvent: TimeElement = {
          ...event,
          startSec: Number.isFinite(event.startSec) ? Math.max(0, event.startSec) : 0,
          durSec: Number.isFinite(event.durSec) ? Math.max(1, Math.floor(event.durSec)) : 1,
        };

        // TODO: we do not use here tree -_-... WHY???
        mutateActive(world => {
          const exists = world.events.some(existing => existing.id === normalizedEvent.id);
          const events = exists
            ? world.events.map(existing => (existing.id === normalizedEvent.id ? normalizedEvent : existing))
            : [...world.events, normalizedEvent];

          return { ...world, events };
        });
      },

      deleteEvent: id => {
        mutateActive(world => ({ ...world, events: world.events.filter(event => event.id !== id) }));
      },

      upsertTrack: track => {
        const name = track.name.trim();

        if (name === "") return;
        const normalizedTrack: Track = { ...track, name };

        mutateActive(world => {
          const exists = world.tracks.some(existing => existing.id === normalizedTrack.id);
          const tracks = exists
            ? world.tracks.map(existing => (existing.id === normalizedTrack.id ? normalizedTrack : existing))
            : [...world.tracks, normalizedTrack];

          return { ...world, tracks };
        });
      },

      deleteTrack: id => {
        const world = state.worlds.find(candidate => candidate.id === state.activeWorldId);

        if (!world || world.tracks.length <= 1 || !world.tracks.some(track => track.id === id)) return false;
        mutateActive(activeWorld => ({
          ...activeWorld,
          tracks: activeWorld.tracks.filter(track => track.id !== id),
          events: activeWorld.events.filter(event => event.trackId !== id),
        }));

        return true;
      },

      dialogEvent,
      setDialogEvent,
      editingTrackId,
      setEditingTrackId,

      get settings() {
        return state.settings;
      },
      setSetting: (key, value) => {
        setState("settings", settings => ({ ...settings, [key]: value }));
        schedulePersist();
      },

      consent: () => state.consent,
      setConsent: consent => {
        setState("consent", consent);
        schedulePersist();
      },

      toasts: () => state.toasts,
      pushToast,
      dismissToast,

      persistNow,

      dispose: () => {
        for (const timer of toastTimers.values()) clearTimeout(timer);
        toastTimers.clear();
        clearInterval(autosaveTimer);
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
