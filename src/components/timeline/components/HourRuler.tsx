import { For, Index, type JSX } from "solid-js";
import { DAY, HOUR } from "../../../constants/time";
import { getTimeByUnit } from "../../../utils/getTimeByUnit";
import { RULER_SHIFT, RULER_SPLIT, RULER_TICK_SLOTS } from "../constants";
import styles from "./HourRuler.module.scss";

type HourRulerProps = {
  /** Absolute start seconds of the hours to render (from the render window). */
  hours: () => number[];
  xForSec: (sec: number) => number;
  pixelsPerHour: () => number;
};

/** Per-index tick style inside an hour cell (index 0 is the hour value). */
function tickClass(index: number): string {
  if (index === Math.floor(RULER_SPLIT / 2)) return `${styles.rulerTick} ${styles.rulerTickMed}`;
  if (index % 3 === 0) return styles.rulerTick;

  return `${styles.rulerTick} ${styles.rulerTickFaint}`;
}

export function HourRuler(props: HourRulerProps): JSX.Element {
  return (
    <Index each={props.hours()}>
      {sec => (
        <div class={styles.rulerUnit} style={{ "--x": `${props.xForSec(sec()) - RULER_SHIFT}px`, "--px-per-hour": `${props.pixelsPerHour()}px` }}>
          <div class={styles.rulerValue}>{getTimeByUnit({ seconds: sec(), unit: HOUR, per: DAY })}</div>
          <For each={RULER_TICK_SLOTS}>{slot => <span class={tickClass(slot)} />}</For>
          <div />
        </div>
      )}
    </Index>
  );
}
