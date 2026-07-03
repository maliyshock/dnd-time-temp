import { createEffect, createMemo, createSignal, onCleanup, onMount, Show, untrack } from "solid-js";
import { createAppStore, secOf } from "./state/store";
import { createTicker } from "./state/ticker";
import { uid } from "./state/persistence";
import { DAY_START, skyAt, starAlphaAt } from "./lib/skymath";
import { formatClock, formatDateLong, SEC_PER_DAY } from "./lib/calendar";
import { getTimeByUnit } from "./lib/getTimeByUnit";
import { StarField } from "./components/sky/StarField";
import { applyConsent } from "./analytics";
import { Header } from "./components/Header";
import { ClockBlock } from "./components/ClockBlock";
import { Sky } from "./components/sky/Sky";
import { Timeline } from "./components/timeline/Timeline";
import { EventDialog } from "./components/dialogs/EventDialog";
import { DateTimeDialog } from "./components/dialogs/DateTimeDialog";
import { WorldsDialog } from "./components/dialogs/WorldsDialog";
import { SettingsDrawer } from "./components/dialogs/SettingsDrawer";
import { CookieBanner } from "./components/dialogs/CookieBanner";
import { TrackDialog } from "./components/dialogs/TrackDialog";
import { Toasts } from "./components/Toasts";
import type { TimeElement, Track } from "./state/types";
import styles from "./App.module.scss";

type ActiveDialog =
  | { kind: "event"; mode: "create" | "edit"; initial: TimeElement }
  | { kind: "dateTime" }
  | { kind: "worlds" }
  | { kind: "track"; mode: "create" | "edit"; track: Track }
  | { kind: "settings" };

export default function App() {
  const store = createAppStore();
  const ticker = createTicker();
  onCleanup(() => {
    ticker.dispose();
    store.dispose();
  });

  const nowSec = createMemo(() => store.currentSecAt(ticker.nowMs()));
  // Sky, sun and stars only need ~1-minute colour resolution (the reference's
  // generateColors builds a per-minute map), so they key off the in-game minute
  // instead of the raw second. This is what lets the full-screen gradient repaint
  // on minute changes rather than every tick.
  const gameMinute = createMemo(() => Math.floor(nowSec() / 60));
  const minuteHour = () => ((gameMinute() * 60) % 86400) / 3600;
  const minuteSec = createMemo(() => gameMinute() * 60);
  const night = createMemo(() => starAlphaAt(minuteHour()) > 0.5);

  interface SkyColors {
    top: number[];
    bot: number[];
    ang: number;
  }
  const skyTarget = createMemo<SkyColors>(() => {
    const sky = skyAt(minuteHour());
    const rgb = (color: string) => color.match(/\d+/g)!.map(Number);
    // Quantise the angle too: at rest the gradient string must be stable, not
    // jitter on sub-degree deltas.
    return { top: rgb(sky.top), bot: rgb(sky.bot), ang: Math.round(sky.ang) };
  });

  const TWEEN_MS = 2000;
  const reducedMotion =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [displaySky, setDisplaySky] = createSignal<SkyColors>(skyTarget());
  {
    let from = skyTarget();
    let to = from;
    let startMs = 0;
    let rafHandle: number | null = null;
    const frame = (now: number): void => {
      const progress = Math.min(1, (now - startMs) / TWEEN_MS);
      const ease = 1 - Math.pow(1 - progress, 3);
      const lerp = (fromChannels: number[], toChannels: number[]) =>
        fromChannels.map((channel, index) => channel + (toChannels[index] - channel) * ease);
      setDisplaySky({
        top: lerp(from.top, to.top),
        bot: lerp(from.bot, to.bot),
        ang: from.ang + (to.ang - from.ang) * ease,
      });
      rafHandle = progress < 1 ? requestAnimationFrame(frame) : null;
    };
    let first = true;
    createEffect(() => {
      const target = skyTarget();
      if (first) {
        first = false;
        setDisplaySky(target);
        return;
      }
      if (reducedMotion) {
        setDisplaySky(target);
        return;
      }
      from = untrack(displaySky);
      to = target;
      startMs = performance.now();
      if (rafHandle == null) rafHandle = requestAnimationFrame(frame);
    });
    onCleanup(() => {
      if (rafHandle != null) cancelAnimationFrame(rafHandle);
    });
  }

  const gradient = createMemo(() => {
    const sky = displaySky();
    const rgb = (channels: number[]) => `rgb(${Math.round(channels[0])}, ${Math.round(channels[1])}, ${Math.round(channels[2])})`;
    return `linear-gradient(${sky.ang}deg, ${rgb(sky.top)} 0%, ${rgb(sky.bot)} 100%)`;
  });

  const starAlpha = createMemo(() => starAlphaAt(minuteHour()));
  // In-game day index with a 06:00 (DAY_START) boundary: it ticks over during
  // daytime when stars are hidden, serving as the field regeneration key.
  const starsDay = createMemo(() =>
    getTimeByUnit({ seconds: Math.max(nowSec() - DAY_START, 0), unit: SEC_PER_DAY, per: 0 }),
  );

  // Full-screen star layer (as in time-tracker): measure its size.
  let starLayerRef: HTMLDivElement | undefined;
  const [starWidth, setStarWidth] = createSignal(0);
  const [starHeight, setStarHeight] = createSignal(0);
  onMount(() => {
    if (!starLayerRef) return;
    const observer = new ResizeObserver(() => {
      setStarWidth(starLayerRef!.clientWidth);
      setStarHeight(starLayerRef!.clientHeight);
    });
    observer.observe(starLayerRef);
    onCleanup(() => observer.disconnect());
  });

  // ---- UI state ----
  // At most one Modal is ever open: a single discriminated signal makes the
  // "one modal" invariant hold by construction — opening any dialog replaces
  // the previous one, so scrims never stack (F5). Cookie banner and toasts are
  // not Modals (no scrim), so they live outside this signal.
  const [activeDialog, setActiveDialog] = createSignal<ActiveDialog | null>(null);
  const closeDialog = () => setActiveDialog(null);
  const [cookieVisible, setCookieVisible] = createSignal(store.consent() === null);
  const [addMode, setAddMode] = createSignal(false);
  const [stepsVisible, setStepsVisible] = createSignal(false);

  const anyModalOpen = () => activeDialog() !== null;

  // ---- time control ----
  const togglePlay = () => {
    store.toggleRunning();
  };

  // Analytics consent gating (§4.7.3).
  createEffect(() => applyConsent(store.consent()));

  // ---- any open Modal pauses time; closing resumes it, unless time was
  // already paused when the modal opened
  let wasRunningBeforeModal = false;
  let modalWasOpen = false;
  createEffect(() => {
    const open = activeDialog() !== null;
    untrack(() => {
      if (open && !modalWasOpen) {
        wasRunningBeforeModal = store.running();
        store.pause();
      } else if (!open && modalWasOpen && wasRunningBeforeModal) {
        store.play();
      }
      modalWasOpen = open;
    });
  });

  // ---- hotkeys (§4.6) ----
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Meta" || event.key === "Control") {
      if (!anyModalOpen()) setStepsVisible(true);
      return;
    }
    if (event.code === "Space") {
      if (event.repeat) return; // holding Space must not rapid-toggle
      if (anyModalOpen()) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      )
        return;
      event.preventDefault();
      togglePlay();
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === "Meta" || event.key === "Control") setStepsVisible(false);
  };
  const onWindowBlur = () => setStepsVisible(false);
  const onVisibilityChange = () => {
    if (document.hidden) store.persistNow();
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", store.persistNow);
  onCleanup(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", store.persistNow);
  });

  return (
    <div class={styles.app} style={{ "--sky-gradient": gradient() }}>
      <div ref={starLayerRef} class={styles.starLayer}>
        <Show when={store.settings.showStars}>
          <StarField width={starWidth} height={starHeight} alpha={starAlpha} running={() => store.running()} day={starsDay} />
        </Show>
      </div>

      <Header
        worldName={() => store.activeWorld().name}
        dateText={() => formatDateLong(nowSec())}
        night={night}
        onOpenWorlds={() => setActiveDialog({ kind: "worlds" })}
        onOpenDatePicker={() => setActiveDialog({ kind: "dateTime" })}
        onOpenSettings={() => setActiveDialog({ kind: "settings" })}
      />

      {/* First-screen body: clocks left, planet right (time-tracker layout).
          position:relative on .body anchors the ⌘ steps panel. */}
      <div class={styles.body}>
        <section class={styles.clocksContainer}>
          <ClockBlock
            clock={() => formatClock(nowSec(), store.settings.timeFormat)}
            date={() => formatDateLong(nowSec())}
            running={() => store.running()}
            night={night}
            highlight={stepsVisible}
            onStep={(deltaSec) => store.stepTime(deltaSec)}
          />
        </section>
        <section class={styles.worldContainer}>
          <Sky
            gameSec={minuteSec}
            running={() => store.running()}
            showSun={() => store.settings.showSun}
            onTogglePlay={togglePlay}
          />
        </section>
      </div>

      <Timeline
        nowSec={nowSec}
        tracks={() => store.activeWorld().tracks}
        events={() => store.activeWorld().events}
        timeFormat={() => store.settings.timeFormat}
        trackLabelMode={() => store.settings.trackLabelMode}
        onSetTrackLabelMode={(mode) => store.setSetting("trackLabelMode", mode)}
        cursorShowsDate={() => store.settings.cursorShowsDate}
        onToggleCursorDate={() =>
          store.setSetting("cursorShowsDate", !store.settings.cursorShowsDate)
        }
        addMode={addMode}
        onSetAddMode={setAddMode}
        onEventClick={(id) => {
          const event = store.activeWorld().events.find((candidate) => candidate.id === id);
          if (event) setActiveDialog({ kind: "event", mode: "edit", initial: { ...event } });
        }}
        onEventChange={(event) => store.upsertEvent(event)}
        onAddAt={(trackId, startSec) => {
          setAddMode(false);
          setActiveDialog({
            kind: "event",
            mode: "create",
            initial: {
              id: uid(),
              trackId,
              title: "",
              description: "",
              startSec,
              durSec: 1800,
              color: "tomato",
            },
          });
        }}
        onTrackClick={(id) => {
          const track = store.activeWorld().tracks.find((candidate) => candidate.id === id);
          if (track) setActiveDialog({ kind: "track", mode: "edit", track: { ...track } });
        }}
        onAddTrack={() =>
          setActiveDialog({ kind: "track", mode: "create", track: { id: uid(), name: "", icon: null } })
        }
      />


      <Show when={(() => { const dialog = activeDialog(); return dialog?.kind === "event" ? dialog : null; })()} keyed>
        {(dialog) => (
          <EventDialog
            mode={dialog.mode}
            initial={dialog.initial}
            tracks={store.activeWorld().tracks}
            timeFormat={store.settings.timeFormat}
            nowSec={nowSec()}
            onSave={(event) => {
              store.upsertEvent(event);
              closeDialog();
            }}
            onDelete={(id) => {
              store.deleteEvent(id);
              closeDialog();
            }}
            onClose={closeDialog}
          />
        )}
      </Show>

      <Show when={activeDialog()?.kind === "dateTime"}>
        <DateTimeDialog
          valueSec={nowSec()}
          timeFormat={store.settings.timeFormat}
          onApply={(sec) => {
            store.setTime(sec);
            closeDialog();
          }}
          onClose={closeDialog}
        />
      </Show>

      <Show when={activeDialog()?.kind === "worlds"}>
        <WorldsDialog
          worlds={() => store.worlds()}
          activeId={() => store.activeWorld().id}
          liveSecOf={(world) => secOf(world, ticker.nowMs())}
          timeFormat={() => store.settings.timeFormat}
          onSwitch={(id) => store.switchWorld(id)}
          onRename={(id, name) => {
            const result = store.renameWorld(id, name);
            if (!result.ok) {
              store.pushToast(result.error);
              return false;
            }
            return true;
          }}
          onCreate={(name) => {
            const result = store.addWorld(name);
            if (!result.ok) {
              store.pushToast(result.error);
              return false;
            }
            store.switchWorld(result.id);
            return true;
          }}
          onDelete={(id) => store.deleteWorld(id)}
          onClose={closeDialog}
        />
      </Show>

      <Show when={(() => { const dialog = activeDialog(); return dialog?.kind === "track" ? dialog : null; })()} keyed>
        {(dialog) => (
          <TrackDialog
            mode={dialog.mode}
            initial={dialog.track}
            eventCount={store.activeWorld().events.filter((event) => event.trackId === dialog.track.id).length}
            onSave={(track) => store.upsertTrack(track)}
            onDelete={(id) => {
              const ok = store.deleteTrack(id);
              if (!ok) store.pushToast("The last track can't be deleted.");
              return ok;
            }}
            onClose={closeDialog}
          />
        )}
      </Show>

      <Show when={activeDialog()?.kind === "settings"}>
        <SettingsDrawer
          settings={store.settings}
          nowSec={nowSec}
          onSet={(key, value) => store.setSetting(key, value)}
          onCookieSettings={() => {
            closeDialog();
            setCookieVisible(true);
          }}
          onClose={closeDialog}
        />
      </Show>

      <Show when={cookieVisible()}>
        <CookieBanner
          onChoice={(consent) => store.setConsent(consent)}
          onDismiss={() => setCookieVisible(false)}
        />
      </Show>

      <Toasts toasts={() => store.toasts()} onDismiss={(id) => store.dismissToast(id)} />
    </div>
  );
}
