import { For } from "solid-js";
import styles from "./Segmented.module.scss";

type SegmentedProps = {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  small?: boolean;
};

export function Segmented(props: SegmentedProps) {
  return (
    <div class={styles.track}>
      <For each={props.options}>
        {(option) => (
          <button
            type="button"
            class={styles.option}
            classList={{ [styles.small]: props.small, [styles.selected]: option === props.value }}
            onClick={() => props.onChange(option)}
          >
            {option}
          </button>
        )}
      </For>
    </div>
  );
}
