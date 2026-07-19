import { createRoot, createSignal } from "solid-js";
import { createStore } from "solid-js/store";
import type { Consent, Settings, TimeElement, Toast, Track, World } from "./types";
import { defaultTracks, load, save, ERA_YEAR, STORE_KEY, type Snapshot, type StorageLike } from "./persistence/persistence";
import { appStorage } from "./persistence/appStorage";
import { YEAR } from "../constants/time";
import { TOAST_AUTO_DISMISS_MS } from "../constants/toast";
import { uid } from "../utils/uid";

const ERR_EMPTY_NAME = "World name can't be empty.";
const ERR_DUPLICATE_NAME = "A world with this name already exists.";

type NameErrorArgs = {
  name: string;
  excludeId?: string;
};

export type AppStore = {
  worlds(): World[];
  activeWorld(): World;

  addWorld(name: string): { ok: true; id: string } | { ok: false; error: string };
  renameWorld(id: string, name: string): { ok: true } | { ok: false; error: string };
  deleteWorld(id: string): boolean;
  switchWorld(id: string): void;
  setWorldSec(id: string, sec: number): void;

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

  dispose(): void;
};

export function createAppStore(opts: { storage?: StorageLike } = {}): AppStore {
  const storage = opts.storage ?? appStorage;

  return createRoot(dispose => {
    const initial = load(storage);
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

    const snapshot = (): Snapshot => ({
      activeWorldId: state.activeWorldId,
      worlds: state.worlds,
      settings: state.settings,
      consent: state.consent,
    });

    const persist = (): void => {
      save({ storage, snapshot: snapshot() });
    };

    // First run: nothing stored yet — persist the seeded state right away so
    // a visit with no interactions still keeps its demo world.
    if (storage.getItem(STORE_KEY) == null) {
      persist();
    }

    /* ------------------------------- helpers ------------------------------- */

    const mutateActive = (update: (world: World) => World): void => {
      const id = state.activeWorldId;

      setState("worlds", worlds => worlds.map(world => (world.id === id ? update(world) : world)));
      persist();
    };

    const nameError = ({ name, excludeId }: NameErrorArgs): string | null => {
      const trimmed = name.trim();

      if (trimmed === "") return ERR_EMPTY_NAME;
      const lower = trimmed.toLowerCase();
      const clash = state.worlds.some(world => world.id !== excludeId && world.name.trim().toLowerCase() === lower);

      return clash ? ERR_DUPLICATE_NAME : null;
    };

    // TODO: should be separate either hook/either context + component or else
    /* -------------------------------- toasts ------------------------------- */

    let nextToastId = 1; // TODO: why there is such a dirty hardcode?
    const toastTimers = new Map<number, ReturnType<typeof setTimeout>>(); // TODO: why there is a map?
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

    const store: AppStore = {
      worlds: () => state.worlds,
      activeWorld,

      addWorld: name => {
        const error = nameError({ name });

        if (error) return { ok: false, error };
        const world: World = {
          id: uid(),
          name: name.trim(),
          // New worlds start at the default date: day start, beginning of the
          // product's flavor era (user decision 2026-06-11; spec leaves the
          // date unspecified).
          sec: ERA_YEAR * YEAR,
          tracks: defaultTracks(),
          events: [],
        };

        setState("worlds", worlds => [...worlds, world]);
        persist();

        return { ok: true, id: world.id };
      },

      renameWorld: (id, name) => {
        const error = nameError({ name, excludeId: id });

        if (error) return { ok: false, error };
        const trimmed = name.trim();

        setState("worlds", worlds => worlds.map(world => (world.id === id ? { ...world, name: trimmed } : world)));
        persist();

        return { ok: true };
      },

      deleteWorld: id => {
        if (state.worlds.length <= 1) return false; // the last world is protected
        if (!state.worlds.some(world => world.id === id)) return false;
        setState("worlds", worlds => worlds.filter(world => world.id !== id));
        if (state.activeWorldId === id) setState("activeWorldId", state.worlds[0].id);
        persist();

        return true;
      },

      switchWorld: id => {
        if (!state.worlds.some(world => world.id === id)) return;
        setState("activeWorldId", id);
        persist();
      },

      setWorldSec: (id, sec) => {
        if (!state.worlds.some(world => world.id === id)) return;
        setState("worlds", worlds => worlds.map(world => (world.id === id ? { ...world, sec: Math.max(0, sec) } : world)));
        persist();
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
        persist();
      },

      consent: () => state.consent,
      setConsent: consent => {
        setState("consent", consent);
        persist();
      },

      toasts: () => state.toasts,
      pushToast,
      dismissToast,

      dispose: () => {
        for (const timer of toastTimers.values()) clearTimeout(timer);
        toastTimers.clear();
        dispose();
      },
    };

    return store;
  });
}
