import type { JSX } from "solid-js";
import { STEP_CONFIG, type Segment } from "../../../constants/time";
import styles from "../ClockBlock.module.scss";
import { TimeChanger } from "./TimeChanger";

type TimeItemProps = {
  segment: Segment;
  value: () => string;
  fadeOut?: boolean;
  highlight?: () => boolean;
  onStep: (deltaSec: number) => void;
};

export function TimeItem(props: TimeItemProps): JSX.Element {
  const stepConfig = () => STEP_CONFIG[props.segment];

  return (
    <div class={styles.itemWrapper} tabindex={0}>
      <TimeChanger stepConfig={stepConfig()} highlight={props.highlight} onStep={props.onStep} />
      <div classList={{ [styles.item]: true, [styles.fadeOut]: props.fadeOut }}>{props.value()}</div>
      <TimeChanger stepConfig={stepConfig()} descender highlight={props.highlight} onStep={props.onStep} />
    </div>
  );
}
