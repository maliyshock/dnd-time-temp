import { type JSX } from "solid-js";
import { useSky } from "./skyContext";
import { Planet } from "./Planet";
import { SunLayer } from "./SunLayer";
import { Clouds } from "./Clouds";
import { Aura } from "./Aura";
import styles from "./Sky.module.scss";

type WorldContainerProps = {
  gameSec: () => number;
  running: () => boolean;
  showSun: () => boolean;
  onTogglePlay: () => void;
};

export function WorldContainer(props: WorldContainerProps): JSX.Element {
  const sky = useSky();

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
