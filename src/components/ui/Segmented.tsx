import { For } from "solid-js";
import styles from "./Segmented.module.scss";

export function Segmented(props: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  small?: boolean;
}) {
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
