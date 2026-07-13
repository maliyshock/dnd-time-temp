import type { JSX } from "solid-js";
import styles from "./IconBtn.module.scss";

type IconBtnProps = {
  children: JSX.Element;
  onClick?: () => void;
  title?: string;
  square?: boolean; //TODO: variant square or shape square (or default)
  selected?: boolean;
};

export function IconBtn(props: IconBtnProps) {
  return (
    <button
      type="button"
      class={styles.iconBtn}
      classList={{ [styles.square]: props.square, [styles.selected]: props.selected }}
      title={props.title}
      aria-label={props.title}
      aria-pressed={props.selected}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </button>
  );
}
