import { createEffect, createMemo, createSignal, onCleanup, untrack, Show } from "solid-js";
import { store } from "./state/appStore";
import { dialogStore } from "./state/dialogStore";
import { createClock } from "./state/clock";
import { createGlobalKeys } from "./state/createGlobalKeys";
import { DAY_START, NIGHT_STAR_ALPHA_MIN } from "./constants/sky";
import { DAY, HOUR } from "./constants/time";
import { skyAt, starAlphaAt } from "./utils/skymath";
import { formatDateLong } from "./utils/calendar";
import { unitInPeriod } from "./utils/unitInPeriod";
import { applyConsent } from "./analytics";
import { Header } from "./components/Header";
import { ClockBlock } from "./components/ClockBlock";
import { WorldContainer } from "./components/WorldContainer";
import { SkyContext } from "./components/WorldContainer/skyContext";
import { StarLayer } from "./components/StarLayer";
import { Timeline } from "./components/timeline/Timeline";
import { AppDialogs } from "./components/AppDialogs";
import { CookieBanner } from "./components/dialogs/CookieBanner";
import { Toasts } from "./components/Toasts";
import styles from "./App.module.scss";

export default function App() {
  const clock = createClock({ store }); // TODO: why do we do this here? Not directly in appStore ?

  onCleanup(() => clock.dispose());

  const { nowSec, nowSecFlooredToMinute, hourOfDay } = clock;
  const starAlpha = createMemo(() => starAlphaAt(hourOfDay()));
  const night = createMemo(() => starAlpha() > NIGHT_STAR_ALPHA_MIN);
  const sky = createMemo(() => skyAt(hourOfDay()));

  // In-game day index with a 06:00 (DAY_START) boundary: it ticks over during
  // daytime when stars are hidden, serving as the field regeneration key.
  const starsDay = createMemo(() => unitInPeriod({ seconds: Math.max(nowSec() - DAY_START * HOUR, 0), unit: DAY, per: 0 }));

  const [cookieVisible, setCookieVisible] = createSignal(store.consent() === null);
  const [addMode, setAddMode] = createSignal(false);
  const [stepsVisible, setStepsVisible] = createSignal(false);

  const anyModalOpen = () => dialogStore.active() !== null;

  const togglePlay = () => {
    store.toggleRunning();
  };

  // Analytics consent gating.
  createEffect(() => applyConsent(store.consent()));

  // ---- any open Modal pauses time; closing resumes it, unless time was
  // already paused when the modal opened
  let wasRunningBeforeModal = false; // TODO: why there are such flags? why we can not read store values directly
  let modalWasOpen = false;

  createEffect(() => {
    const open = dialogStore.active() !== null;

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
    <div class={styles.app} style={{ "--sky-top": sky().top, "--sky-bot": sky().bot, "--sky-ang": `${sky().ang}deg` }}>
        <StarLayer show={() => store.settings.showStars} alpha={starAlpha} running={() => store.running()} day={starsDay} />

        <Header worldName={() => store.activeWorld().name} dateText={() => formatDateLong(nowSec())} night={night} />

        <div class={styles.body}>
          <section class={styles.clocksContainer}>
            <ClockBlock nowSec={nowSec} timeFormat={() => store.settings.timeFormat} highlight={stepsVisible} onStep={deltaSec => store.stepTime(deltaSec)} />
          </section>
          <section class={styles.worldContainer}>
            <SkyContext.Provider value={sky}>
              <WorldContainer
                gameSec={nowSecFlooredToMinute}
                running={() => store.running()}
                showSun={() => store.settings.showSun}
                onTogglePlay={togglePlay}
              />
            </SkyContext.Provider>
          </section>
        </div>

        <Timeline
          nowSec={nowSec}
          tracks={() => store.activeWorld().tracks}
          events={() => store.activeWorld().events}
          timeFormat={() => store.settings.timeFormat}
          trackLabelMode={() => store.settings.trackLabelMode}
          onSetTrackLabelMode={mode => store.setSetting("trackLabelMode", mode)}
          cursorShowsDate={() => store.settings.cursorShowsDate}
          onToggleCursorDate={() => store.setSetting("cursorShowsDate", !store.settings.cursorShowsDate)}
          addMode={addMode}
          onSetAddMode={setAddMode}
          onEventChange={event => store.upsertEvent(event)}
        />

        <AppDialogs clock={clock} nowSec={nowSec} setCookieVisible={setCookieVisible} />

        <Show when={cookieVisible()}>
          <CookieBanner onChoice={consent => store.setConsent(consent)} onDismiss={() => setCookieVisible(false)} />
        </Show>

        <Toasts toasts={() => store.toasts()} onDismiss={id => store.dismissToast(id)} />
    </div>
  );
}
