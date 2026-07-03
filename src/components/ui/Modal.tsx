import { onCleanup, type JSX } from "solid-js";
import { Portal } from "solid-js/web";
import styles from "./Modal.module.scss";

export function Modal(props: { onClose: () => void; children: JSX.Element; align?: "center" | "right" }) {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") props.onClose();
  };
  document.addEventListener("keydown", onKey);
  onCleanup(() => document.removeEventListener("keydown", onKey));

  const right = () => props.align === "right";

  return (
    <Portal>
      <div
        class={styles.scrim}
        classList={{ [styles.right]: right() }}
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose();
        }}
      >
        <div class={styles.content}>{props.children}</div>
      </div>
    </Portal>
  );
}
