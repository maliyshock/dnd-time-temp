import { createEffect } from "solid-js";
import { store } from "./state/appStore";
import { dialogStore } from "./state/dialogStore";
import { createGlobalKeys } from "./state/createGlobalKeys";
import { createModalPause } from "./state/createModalPause";
import { applyConsent } from "./analytics";
import { BackgroundGradient } from "./components/BackgroundGradient";
import { Header } from "./components/Header";
import { ClockBlock } from "./components/clocks/ClockBlock";
import { WorldContainer } from "./components/WorldContainer";
import { StarLayer } from "./components/star-layer/StarLayer";
import { Timeline } from "./components/timeline/Timeline";
import { AppDialogs } from "./components/AppDialogs";
import { CookieBanner } from "./components/dialogs/CookieBanner";
import { Toasts } from "./components/Toasts";
import styles from "./App.module.scss";

export default function App() {
  const anyModalOpen = () => dialogStore.active() !== null;

  // Analytics consent gating.
  createEffect(() => applyConsent(store.consent()));

  createModalPause({ anyModalOpen });

  createGlobalKeys({ anyModalOpen });

  return (
    <BackgroundGradient>
      <StarLayer />

      <Header />

      <div class={styles.body}>
        <section class={styles.clocksContainer}>
          <ClockBlock />
        </section>
        <section class={styles.worldContainer}>
          <WorldContainer />
        </section>
      </div>

      <Timeline />

      <AppDialogs />

      <CookieBanner />

      <Toasts />
    </BackgroundGradient>
  );
}
