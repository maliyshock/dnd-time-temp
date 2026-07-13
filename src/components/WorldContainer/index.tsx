import { createMemo, type JSX } from "solid-js";
import { hourOfDay, skyAt } from "../../utils/skymath";
import { Planet } from "./Planet";
import { SunLayer } from "./SunLayer";
import { Clouds } from "./Clouds";
import { Aura } from "./Aura";
import styles from "./Sky.module.scss";

export function WorldContainer(props: {
  gameSec: () => number;
  running: () => boolean;
  showSun: () => boolean;
  onTogglePlay: () => void;
}): JSX.Element {
  const sky = createMemo(() => skyAt(hourOfDay(props.gameSec())));

  return (
    <div
      data-testid="sky"
      class={styles.sky}
      data-paused={!props.running() ? "true" : undefined}
    >
      <SunLayer gameSec={props.gameSec} visible={props.showSun} />
      <div class={styles.auraClouds} data-testid="aura-clouds">
        <Aura color={() => sky().bot} scaleUp={1.5} transparencyStart={60} />
        <Clouds running={props.running} zBehind={1} zFront={3} />
        <div class={styles.planetSlot}>
          <Planet
            gameSec={props.gameSec}
            running={props.running}
            onToggle={props.onTogglePlay}
          />
        </div>
      </div>
    </div>
  );
}
