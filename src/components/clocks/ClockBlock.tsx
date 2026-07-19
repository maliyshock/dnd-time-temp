import { createMemo, Show, type JSX } from "solid-js";
import { store } from "../../state/appStore";
import { clocksStore } from "../../state/clocksStore";
import { uiStore } from "../../state/uiStore";
import { clockPieces } from "../../utils/calendar";
import styles from "./ClockBlock.module.scss";
import { TimeItem } from "./components/TimeItem";

// TODO: uiStore.stepsVisible - на кой хер было так сделано мне не ведомо. Все делается через css и есть живой пример в time-tracker
//  он еще их и пропдрилит... капец
export function ClockBlock(): JSX.Element {
  const parsed = createMemo(() => clockPieces(clocksStore.nowSec(), store.settings.timeFormat));
  const step = (deltaSec: number) => clocksStore.stepTime(deltaSec);

  return (
    <div class={styles.clocks} data-testid="clock-block">
      <div class={styles.display}>
        <TimeItem segment="hours" value={() => parsed().hours} highlight={uiStore.stepsVisible} onStep={step} />:
        <TimeItem segment="minutes" value={() => parsed().minutes} highlight={uiStore.stepsVisible} onStep={step} />:
        <TimeItem segment="seconds" value={() => parsed().seconds} fadeOut highlight={uiStore.stepsVisible} onStep={step} />
        <Show when={parsed().meridiem}>
          <span class={styles.meridiem}>{parsed().meridiem}</span>
        </Show>
      </div>
    </div>
  );
}
