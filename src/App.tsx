// App shell: creates the store singleton + ticker and wires every prop-driven
// component together (plan Task 13). Layout per design-spec §3: header 64 /
// sky band (flex) / timeline 470, with the day-cycle gradient on the root so
// the translucent header blends over it (as in the design mocks).

import { createEffect, createMemo, createSignal, onCleanup, onMount, Show } from "solid-js";
import { createAppStore, secOf } from "./state/store";
import { createTicker } from "./state/ticker";
import { uid } from "./state/persistence";
import { DAY_START, skyAt, starAlphaAt } from "./lib/skymath";
import { formatClock, formatDateLong, SEC_PER_DAY } from "./lib/calendar";
import { getTimeByUnit } from "./lib/getTimeByUnit";
import { StarField } from "./components/sky/StarField";
import { setPausedEffect } from "./audio/engine";
import { playPauseDrop, uiClick } from "./audio/sfx";
import { applyConsent } from "./analytics";
import { Header } from "./components/Header";
import { ClockBlock } from "./components/ClockBlock";
import { Sky } from "./components/sky/Sky";
import { Timeline } from "./components/timeline/Timeline";
import { EventDialog } from "./components/dialogs/EventDialog";
import { DateTimeDialog } from "./components/dialogs/DateTimeDialog";
import { WorldsDialog } from "./components/dialogs/WorldsDialog";
import { WorldEditDialog } from "./components/dialogs/WorldEditDialog";
import { SettingsDrawer } from "./components/dialogs/SettingsDrawer";
import { CookieBanner } from "./components/dialogs/CookieBanner";
import { TrackDialog } from "./components/dialogs/TrackDialog";
import { Toasts } from "./components/Toasts";
import type { TimeElement, Track } from "./state/types";
import styles from "./App.module.scss";

interface EventDlgState {
  mode: "create" | "edit";
  initial: TimeElement;
}

interface WorldEditState {
  mode: "create" | "edit";
  id?: string;
  initialName: string;
}

interface TrackDlgState {
  mode: "create" | "edit";
  track: Track;
}

export default function App() {
  const store = createAppStore();
  const ticker = createTicker(() => store.running());
  onCleanup(() => ticker.dispose());

  const nowSec = createMemo(() => store.currentSecAt(ticker.nowMs()));
  const hourOfDay = () => (nowSec() % 86400) / 3600;
  const night = createMemo(() => starAlphaAt(hourOfDay()) > 0.5);

  interface SkyColors {
    top: number[];
    bot: number[];
    ang: number;
  }
  const skyTarget = createMemo<SkyColors>(() => {
    const s = skyAt(hourOfDay());
    const rgb = (c: string) => c.match(/\d+/g)!.map(Number);
    return { top: rgb(s.top), bot: rgb(s.bot), ang: s.ang };
  });

  // Cross-fade the sky toward the target colour, easing over ~2s like
  // time-tracker's Background motion transition. Crucially it eases on EVERY
  // change, however small: the previous absolute settle threshold snapped small
  // deltas instantly, so scrubbing within the calm evening/night showed no
  // transition at all. Ticked every frame (even while paused) via nowMs.
  const TAU = 0.6;
  const [displaySky, setDisplaySky] = createSignal<SkyColors>(skyTarget());
  {
    let disp = skyTarget();
    let lastMs = performance.now();
    createEffect(() => {
      ticker.nowMs();
      const tgt = skyTarget();
      const now = performance.now();
      const dt = Math.min((now - lastMs) / 1000, 0.1);
      lastMs = now;
      // Idle only once essentially arrived, so a tiny epsilon still lets slow
      // night changes animate rather than snap.
      const arrived =
        Math.abs(disp.ang - tgt.ang) < 0.01 &&
        disp.top.every((v, i) => Math.abs(v - tgt.top[i]) < 0.02) &&
        disp.bot.every((v, i) => Math.abs(v - tgt.bot[i]) < 0.02);
      if (arrived) {
        if (disp !== tgt) {
          disp = tgt;
          setDisplaySky(tgt);
        }
        return;
      }
      const k = 1 - Math.exp(-dt / TAU);
      const ease = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * k);
      disp = {
        top: ease(disp.top, tgt.top),
        bot: ease(disp.bot, tgt.bot),
        ang: disp.ang + (tgt.ang - disp.ang) * k,
      };
      setDisplaySky(disp);
    });
  }

  const gradient = createMemo(() => {
    const d = displaySky();
    const rgb = (c: number[]) => `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
    return `linear-gradient(${d.ang}deg, ${rgb(d.top)} 0%, ${rgb(d.bot)} 100%)`;
  });

  const starAlpha = createMemo(() => starAlphaAt(hourOfDay()));
  // In-game day index with a 06:00 (DAY_START) boundary: it ticks over during
  // daytime when stars are hidden, serving as the field regeneration key.
  const starsDay = createMemo(() =>
    getTimeByUnit({ seconds: Math.max(nowSec() - DAY_START, 0), unit: SEC_PER_DAY, per: 0 }),
  );

  // Full-screen star layer (as in time-tracker): measure its size.
  let starLayerRef: HTMLDivElement | undefined;
  const [starW, setStarW] = createSignal(0);
  const [starH, setStarH] = createSignal(0);
  onMount(() => {
    if (!starLayerRef) return;
    const observer = new ResizeObserver(() => {
      setStarW(starLayerRef!.clientWidth);
      setStarH(starLayerRef!.clientHeight);
    });
    observer.observe(starLayerRef);
    onCleanup(() => observer.disconnect());
  });

  // ---- UI state ----
  const [eventDlg, setEventDlg] = createSignal<EventDlgState | null>(null);
  const [dateDlgOpen, setDateDlgOpen] = createSignal(false);
  const [worldsOpen, setWorldsOpen] = createSignal(false);
  const [worldEdit, setWorldEdit] = createSignal<WorldEditState | null>(null);
  const [trackDlg, setTrackDlg] = createSignal<TrackDlgState | null>(null);
  const [settingsOpen, setSettingsOpen] = createSignal(false);
  const [cookieVisible, setCookieVisible] = createSignal(store.consent() === null);
  const [addMode, setAddMode] = createSignal(false);
  const [stepsVisible, setStepsVisible] = createSignal(false);
  const [soundOn] = createSignal(false);

  const anyModalOpen = () =>
    eventDlg() !== null ||
    dateDlgOpen() ||
    worldsOpen() ||
    worldEdit() !== null ||
    trackDlg() !== null ||
    settingsOpen();

  // ---- time control ----
  const togglePlay = () => {
    store.toggleRunning();
    playPauseDrop();
  };

  // Audio "frozen world" effect follows the running state (§4.5.4).
  createEffect(() => setPausedEffect(!store.running()));

  // Analytics consent gating (§4.7.3).
  createEffect(() => applyConsent(store.consent()));

  // ---- date/time dialog pauses time while open (§4.1.3) ----
  let wasRunningBeforePicker = false;
  const openDateDlg = () => {
    wasRunningBeforePicker = store.running();
    store.pause();
    setDateDlgOpen(true);
  };
  const closeDateDlg = () => {
    setDateDlgOpen(false);
    if (wasRunningBeforePicker) store.play();
  };

  // // ---- sound toggle (§4.5.5) ----
  // const toggleSound = () => {
  //   const next = !isSoundEnabled();
  //   if (next) {
  //     setSoundEnabled(true);
  //     // Let the master gain ramp up first so the feedback click is audible.
  //     setTimeout(() => uiClick(), 250);
  //   } else {
  //     // Click first so it rides the fade-out.
  //     uiClick();
  //     setSoundEnabled(false);
  //   }
  //   setSoundOn(next);
  // };

  // ---- hotkeys (§4.6) ----
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Meta" || e.key === "Control") {
      if (!anyModalOpen()) setStepsVisible(true);
      return;
    }
    if (e.code === "Space") {
      if (e.repeat) return; // holding Space must not rapid-toggle
      if (anyModalOpen()) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      )
        return;
      e.preventDefault();
      togglePlay();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === "Meta" || e.key === "Control") setStepsVisible(false);
  };
  const onWindowBlur = () => setStepsVisible(false);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  onCleanup(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
  });

  return (
    <div class={styles.app} style={{ "--sky-gradient": gradient() }}>
      <div ref={starLayerRef} class={styles.starLayer}>
        <Show when={store.settings.showStars}>
          <StarField w={starW} h={starH} alpha={starAlpha} running={() => store.running()} day={starsDay} />
        </Show>
      </div>

      <Header
        worldName={() => store.activeWorld().name}
        dateText={() => formatDateLong(nowSec())}
        night={night}
        soundOn={soundOn}
        onOpenWorlds={() => setWorldsOpen(true)}
        onOpenDatePicker={openDateDlg}
        onToggleSound={() => {}}
        onOpenSettings={() => {
          uiClick();
          setSettingsOpen(true);
        }}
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
            onStep={(d) => store.stepTime(d)}
          />
        </section>
        <section class={styles.worldContainer}>
          <Sky
            gameSec={nowSec}
            animSec={ticker.animSec}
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
          const ev = store.activeWorld().events.find((e) => e.id === id);
          if (ev) setEventDlg({ mode: "edit", initial: { ...ev } });
        }}
        onEventChange={(e) => store.upsertEvent(e)}
        onAddAt={(trackId, startSec) => {
          setAddMode(false);
          setEventDlg({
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
          const t = store.activeWorld().tracks.find((x) => x.id === id);
          if (t) setTrackDlg({ mode: "edit", track: { ...t } });
        }}
        onAddTrack={() =>
          setTrackDlg({ mode: "create", track: { id: uid(), name: "", icon: null } })
        }
      />


      <Show when={eventDlg()} keyed>
        {(dlg) => (
          <EventDialog
            mode={dlg.mode}
            initial={dlg.initial}
            tracks={store.activeWorld().tracks}
            timeFormat={store.settings.timeFormat}
            nowSec={nowSec()}
            onSave={(e) => {
              store.upsertEvent(e);
              setEventDlg(null);
            }}
            onDelete={(id) => {
              store.deleteEvent(id);
              setEventDlg(null);
            }}
            onClose={() => setEventDlg(null)}
          />
        )}
      </Show>

      <Show when={dateDlgOpen()}>
        <DateTimeDialog
          valueSec={nowSec()}
          timeFormat={store.settings.timeFormat}
          onApply={(sec) => {
            store.setTime(sec);
            closeDateDlg();
          }}
          onClose={closeDateDlg}
        />
      </Show>

      <Show when={worldsOpen()}>
        <WorldsDialog
          worlds={() => store.worlds()}
          activeId={() => store.activeWorld().id}
          liveSecOf={(w) => secOf(w, ticker.nowMs())}
          timeFormat={() => store.settings.timeFormat}
          onSwitch={(id) => store.switchWorld(id)}
          onEdit={(id) => {
            const w = store.worlds().find((x) => x.id === id);
            if (w) setWorldEdit({ mode: "edit", id, initialName: w.name });
          }}
          onDelete={(id) => store.deleteWorld(id)}
          onAdd={() => setWorldEdit({ mode: "create", initialName: "" })}
          onClose={() => setWorldsOpen(false)}
        />
      </Show>

      <Show when={worldEdit()} keyed>
        {(we) => (
          <WorldEditDialog
            mode={we.mode}
            initialName={we.initialName}
            onSave={(name) => {
              if (we.mode === "create") {
                const r = store.addWorld(name);
                if (!r.ok) {
                  store.pushToast(r.error);
                  return false;
                }
                store.switchWorld(r.id);
                return true;
              }
              const r = store.renameWorld(we.id!, name);
              if (!r.ok) {
                store.pushToast(r.error);
                return false;
              }
              return true;
            }}
            onClose={() => setWorldEdit(null)}
          />
        )}
      </Show>

      <Show when={trackDlg()} keyed>
        {(dlg) => (
          <TrackDialog
            mode={dlg.mode}
            initial={dlg.track}
            eventCount={store.activeWorld().events.filter((e) => e.trackId === dlg.track.id).length}
            onSave={(t) => store.upsertTrack(t)}
            onDelete={(id) => {
              const ok = store.deleteTrack(id);
              if (!ok) store.pushToast("The last track can't be deleted.");
              return ok;
            }}
            onClose={() => setTrackDlg(null)}
          />
        )}
      </Show>

      <Show when={settingsOpen()}>
        <SettingsDrawer
          settings={store.settings}
          nowSec={nowSec}
          onSet={(k, v) => store.setSetting(k, v)}
          onCookieSettings={() => {
            setSettingsOpen(false);
            setCookieVisible(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      </Show>

      <Show when={cookieVisible()}>
        <CookieBanner
          onChoice={(c) => store.setConsent(c)}
          onDismiss={() => setCookieVisible(false)}
        />
      </Show>

      <Toasts toasts={() => store.toasts()} onDismiss={(id) => store.dismissToast(id)} />
    </div>
  );
}
