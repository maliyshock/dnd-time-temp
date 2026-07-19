import { onCleanup, type JSX } from "solid-js";
import { Portal } from "solid-js/web";
import styles from "./Modal.module.scss";

type ModalProps = {
  onClose: () => void;
  children: JSX.Element;
  align?: "center" | "right";
};

export function Modal(props: ModalProps) {
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") props.onClose();
  };

  document.addEventListener("keydown", onKey);
  onCleanup(() => document.removeEventListener("keydown", onKey));

  const right = () => props.align === "right";

  return (
    <Portal>
      <div
        class={styles.scrim}
        classList={{ [styles.right]: right() }}
        onClick={(event) => {
          if (event.target === event.currentTarget) props.onClose();
        }}
      >
        <div class={styles.content}>{props.children}</div>
      </div>
    </Portal>
  );
}
