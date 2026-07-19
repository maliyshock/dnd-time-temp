import { createMemo, For, type JSX } from "solid-js";
import { type StepConfig } from "../../../constants/time";
import styles from "../ClockBlock.module.scss";
import { UpIcon } from "./UpIcon";

type TimeChangerProps = {
  stepConfig: StepConfig;
  descender?: boolean;
  highlight?: () => boolean;
  onStep: (deltaSec: number) => void;
};

const DEFAULT_STEP = 1;

export function TimeChanger(props: TimeChangerProps): JSX.Element {
  const arrowVariation = Math.floor(Math.random() * 3);

  const pills = createMemo(() => {
    const rest = props.stepConfig.steps.slice(1);

    return props.descender ? rest : rest.slice().reverse();
  });

  const onChange = (step: number) => props.onStep((props.descender ? -step : step) * props.stepConfig.unit);

  return (
    <div
      classList={{
        [styles.changer]: true,
        [styles.descender]: props.descender,
        [styles.highlighted]: props.highlight?.(),
      }}
    >
      <div class={styles.changerButtonWrapper}>
        <button type="button" class={styles.changerButton} onMouseDown={() => onChange(DEFAULT_STEP)}>
          {/*TODO: really weird classlist*/}
          <span classList={{ [styles.changerValue]: true, [styles.wide]: String(DEFAULT_STEP).length > 1 }}>{DEFAULT_STEP}</span>
          <UpIcon variation={arrowVariation} class={styles.changerIcon} />
        </button>
      </div>

      <div class={styles.stepsWrapper}>
        <ul class={styles.steps}>
          <For each={pills()}>
            {step => (
              <li class={styles.stepItem} onClick={() => onChange(step)}>
                <button type="button" class={styles.stepButton}>
                  <span classList={{ [styles.stepValue]: true, [styles.wide]: String(step).length > 1 }}>{step}</span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  );
}
