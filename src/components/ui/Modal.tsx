import { onCleanup, type JSX } from "solid-js";
import { Portal } from "solid-js/web";
import styles from "./Modal.module.scss";

// Mount-ordered stack of open modals; Esc targets the last entry only.
const modalStack: symbol[] = [];

export function Modal(props: { onClose: () => void; children: JSX.Element; align?: "center" | "right" }) {
  const id = Symbol("modal");
  modalStack.push(id);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (modalStack[modalStack.length - 1] !== id) return;
    props.onClose();
  };
  document.addEventListener("keydown", onKey);
  onCleanup(() => {
    document.removeEventListener("keydown", onKey);
    const i = modalStack.indexOf(id);
    if (i >= 0) modalStack.splice(i, 1);
  });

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
