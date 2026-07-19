import type { JSX } from "solid-js";
import styles from "./Button.module.scss";

type ButtonKind = "primary" | "secondary" | "ghost" | "danger";

// TODO: danger is not about button variant, but collor of the button

type ButtonProps = {
  kind?: ButtonKind;
  small?: boolean;
  wide?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  children: JSX.Element;
};

export function Button(props: ButtonProps) {
  return (
    <button
      class={styles.btn}
      classList={{
        [styles[props.kind ?? "secondary"]]: true,
        [styles.small]: props.small,
        [styles.wide]: props.wide,
      }}
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </button>
  );
}
