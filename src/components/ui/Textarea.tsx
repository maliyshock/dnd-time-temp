import { Show } from "solid-js";
import { FIELD_CLASS, Label } from "./Input";
import styles from "./Textarea.module.scss";

type TextareaProps = {
  label?: string;
  value: string;
  onInput: (value: string) => void;
  placeholder?: string;
  rows?: number;
};

export function Textarea(props: TextareaProps) {
  return (
    <div class={styles.field}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <textarea
        class={`${FIELD_CLASS} ${styles.textarea}`}
        rows={props.rows ?? 3}
        value={props.value}
        placeholder={props.placeholder}
        onInput={(event) => props.onInput(event.currentTarget.value)}
      />
    </div>
  );
}
