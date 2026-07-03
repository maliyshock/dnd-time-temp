import { createEffect, createMemo, createSignal, onCleanup, untrack, Show } from "solid-js";
import { createAppStore } from "./state/store";
import { createTicker } from "./state/ticker";
import { createSkyGradient } from "./state/createSkyGradient";
import { createGlobalKeys } from "./state/createGlobalKeys";
import { uid } from "./state/persistence";
import { DAY_START } from "./constants/sky";
import { DAY } from "./constants/time";
import { starAlphaAt } from "./utils/skymath";
import { formatClock, formatDateLong } from "./utils/calendar";
import { getTimeByUnit } from "./utils/getTimeByUnit";
import { applyConsent } from "./analytics";
import { Header } from "./components/Header";
import { ClockBlock } from "./components/ClockBlock";
import { WorldContainer } from "./components/WorldContainer";
import { StarLayer } from "./components/StarLayer";
import { Timeline } from "./components/timeline/Timeline";
import { AppDialogs, type ActiveDialog } from "./components/AppDialogs";
import { CookieBanner } from "./components/dialogs/CookieBanner";
import { Toasts } from "./components/Toasts";
import styles from "./App.module.scss";

export default function App() {
  const store = createAppStore();
  const ticker = createTicker();
  onCleanup(() => {
    ticker.dispose();
    store.dispose();
  });

  const nowSec = createMemo(() => store.currentSecAt(ticker.nowMs()));
  const gameMinute = createMemo(() => Math.floor(nowSec() / 60));
  const minuteHour = () => ((gameMinute() * 60) % 86400) / 3600;
  const minuteSec = createMemo(() => gameMinute() * 60);
  const night = createMemo(() => starAlphaAt(minuteHour()) > 0.5);

  const gradient = createSkyGradient(minuteHour);

  const starAlpha = createMemo(() => starAlphaAt(minuteHour()));
  // In-game day index with a 06:00 (DAY_START) boundary: it ticks over during
  // daytime when stars are hidden, serving as the field regeneration key.
  const starsDay = createMemo(() =>
    getTimeByUnit({ seconds: Math.max(nowSec() - DAY_START, 0), unit: DAY, per: 0 }),
  );

  // At most one Modal is ever open: a single discriminated signal makes the
  // "one modal" invariant hold by construction — opening any dialog replaces
  // the previous one, so scrims never stack (F5).
  const [activeDialog, setActiveDialog] = createSignal<ActiveDialog | null>(null);
  const closeDialog = () => setActiveDialog(null);
  const [cookieVisible, setCookieVisible] = createSignal(store.consent() === null);
  const [addMode, setAddMode] = createSignal(false);
  const [stepsVisible, setStepsVisible] = createSignal(false);

  const anyModalOpen = () => activeDialog() !== null;

  const togglePlay = () => {
    store.toggleRunning();
  };

  // Analytics consent gating.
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

  createGlobalKeys({
    anyModalOpen,
    togglePlay,
    setStepsVisible,
    persistNow: store.persistNow,
  });

  return (
    <div class={styles.app} style={{ "--sky-gradient": gradient() }}>
      <StarLayer
        show={() => store.settings.showStars}
        alpha={starAlpha}
        running={() => store.running()}
        day={starsDay}
      />

      <Header
        worldName={() => store.activeWorld().name}
        dateText={() => formatDateLong(nowSec())}
        night={night}
        onOpenWorlds={() => setActiveDialog({ kind: "worlds" })}
        onOpenDatePicker={() => setActiveDialog({ kind: "dateTime" })}
        onOpenSettings={() => setActiveDialog({ kind: "settings" })}
      />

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
          <WorldContainer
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

      <AppDialogs
        store={store}
        ticker={ticker}
        activeDialog={activeDialog}
        closeDialog={closeDialog}
        nowSec={nowSec}
        setCookieVisible={setCookieVisible}
      />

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
