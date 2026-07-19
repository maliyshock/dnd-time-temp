import { createMemo, type JSX } from "solid-js";
import { Planet } from "./Planet";
import { SunLayer } from "./SunLayer";
import { Clouds } from "./Clouds";
import { Aura } from "./Aura";
import styles from "./Sky.module.scss";
import { store } from "../../state/appStore";
import { clocksStore } from "../../state/clocksStore";
import { skyAt } from "../../utils/skymath";

export function WorldContainer(): JSX.Element {
  const { nowSecFlooredToMinute, running } = clocksStore;
  const sky = createMemo(() => skyAt(clocksStore.hourOfDay()));

  return (
    <div data-testid="sky" class={styles.sky}>
      <SunLayer gameSec={nowSecFlooredToMinute} visible={() => store.settings.showSun} auraColor={() => sky().bot} />
      <div class={styles.auraClouds} data-testid="aura-clouds">
        <Aura color={() => sky().bot} scaleUp={1.5} transparencyStart={60} />
        <Clouds running={running} zBehind={1} zFront={3} />
        <div class={styles.planetSlot}>
          <Planet gameSec={nowSecFlooredToMinute} running={running} onToggle={clocksStore.toggleRunning} />
        </div>
      </div>
    </div>
  );
}
