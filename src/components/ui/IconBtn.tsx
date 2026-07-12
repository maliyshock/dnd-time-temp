import type { JSX } from "solid-js";
import styles from "./IconBtn.module.scss";

type IconBtnProps = { children: JSX.Element; onClick?: () => void; title?: string };

export function IconBtn(props: IconBtnProps) {
  return (
    <button
      type="button"
      class={styles.iconBtn}
      title={props.title}
      aria-label={props.title}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </button>
  );
}
