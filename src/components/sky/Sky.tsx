import {
  createMemo,
  createSignal,
  type JSX,
} from "solid-js";
import { skyAt } from "../../lib/skymath";
import { Planet } from "./Planet";
import { SunLayer } from "./SunLayer";
import { Clouds } from "./Clouds";
import { Aura } from "./Aura";
import styles from "./Sky.module.scss";

export function Sky(props: {
  gameSec: () => number;
  animSec: () => number;
  running: () => boolean;
  showSun: () => boolean;
  onTogglePlay: () => void;
}): JSX.Element {
  // let containerRef: HTMLDivElement | undefined;
  // let planetWrapRef: HTMLDivElement | undefined;
  //
  // const [w, setW] = createSignal(0);
  const [h] = createSignal(0);
  // const [cx, setCx] = createSignal(0);
  // const [cy, setCy] = createSignal(0);

  const hourOfDay = () => (props.gameSec() % 86400) / 3600;
  const sky = createMemo(() => skyAt(hourOfDay()));
  // Planet diameter: 48% of the band height, snapped to the 16px pixel grid.
  const planetSize = createMemo(() =>
    Math.max(96, Math.min(192, Math.round((h() * 0.48) / 16) * 16)),
  );

  // const measure = () => {
  //   if (!containerRef || !planetWrapRef) return;
  //   const c = containerRef.getBoundingClientRect();
  //   setW(containerRef.clientWidth);
  //   setH(containerRef.clientHeight);
  //   const p = planetWrapRef.getBoundingClientRect();
  //   setCx(p.left + p.width / 2 - c.left);
  //   setCy(p.top + p.height / 2 - c.top);
  // };

  // //
  // createEffect(() => {
  //   planetSize();
  //   measure();
  // });

  return (
    <div
      data-testid="sky"
      class={styles.sky}
      data-paused={!props.running() ? "true" : undefined}
    >
      <SunLayer
        cx={() => 0}
        cy={() => 0}
        w={() => 0}
        h={() => 0}
        gameSec={props.gameSec}
        visible={props.showSun}
      />
      <div class={styles.auraClouds} data-testid="aura-clouds">
        <Aura color={() => sky().bot} scaleUp={1.5} transparencyStart={60} />
        <Clouds
          animSec={props.animSec}
          gameSec={props.gameSec}
          cx={() => 0}
          cy={() => 0}
          planetSize={planetSize}
          zBehind={1}
          zFront={3}
        />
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
