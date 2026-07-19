import { For, Show } from "solid-js";
import { FIELD_CLASS, Label } from "./Input";
import styles from "./Select.module.scss";

type SelectProps = {
  label?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

export function Select(props: SelectProps) {
  return (
    <div class={styles.field}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <div class={styles.wrap}>
        <select
          class={`${FIELD_CLASS} ${styles.select}`}
          value={props.value}
          onChange={(event) => props.onChange(event.currentTarget.value)}
        >
          <For each={props.options}>{(option) => <option value={option.value}>{option.label}</option>}</For>
        </select>
        <svg class={styles.chevron} width="12" height="12" viewBox="0 0 16 16">
          <polyline
            points="4,6 8,10.5 12,6"
            stroke-width="1.8"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
