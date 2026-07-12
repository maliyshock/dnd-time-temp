import type { JSX } from "solid-js";
import styles from "./IconBtn.module.scss";

type IconBtnProps = { children: JSX.Element; onClick?: () => void; title?: string };

export function IconBtn({ children, onClick, title }: IconBtnProps) {
  return (
    <button
      type="button"
      class={styles.iconBtn}
      title={title}
      aria-label={title}
      onClick={() => onClick?.()}
    >
      {children}
    </button>
  );
}
