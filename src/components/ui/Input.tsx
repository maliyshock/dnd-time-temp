import { Show, onMount, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { WarnIcon } from "./icon/glyphs/warn";
import styles from "./Input.module.scss";

/** Shared class for native form fields: no UA outline, design placeholder color. */
export const FIELD_CLASS = "ui-field";

type LabelProps = {
  children: JSX.Element;
};

export function Label(props: LabelProps) {
  return <div class={styles.label}>{props.children}</div>;
}

type InputProps = {
  label?: string;
  value: string;
  onInput: (value: string) => void;
  placeholder?: string;
  error?: string;
  suffix?: string;
  type?: string;
  readOnly?: boolean;
  onClick?: () => void;
  autofocus?: boolean;
};

export function Input(props: InputProps) {
  let inputEl: HTMLInputElement | undefined;

  onMount(() => {
    if (props.autofocus) inputEl?.focus();
  });
  
return (
    <div class={styles.field}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <div
        class={styles.box}
        classList={{ [styles.error]: Boolean(props.error), [styles.clickable]: Boolean(props.onClick) }}
        onClick={() => props.onClick?.()}
      >
        <input
          ref={inputEl}
          class={`${FIELD_CLASS} ${styles.input}`}
          type={props.type ?? "text"}
          value={props.value}
          placeholder={props.placeholder}
          readonly={props.readOnly}
          onInput={(event) => props.onInput(event.currentTarget.value)}
        />
        <Show when={props.suffix}>
          <span class={styles.suffix}>{props.suffix}</span>
        </Show>
      </div>
      <Show when={props.error}>
        <div class={styles.errorRow}>
          <WarnIcon color={FP.coralInk} size="tiny" />
          <span class={styles.errorText}>{props.error}</span>
        </div>
      </Show>
    </div>
  );
}
