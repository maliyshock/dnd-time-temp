import { For, onCleanup, onMount, type JSX } from "solid-js";
import type { Toast } from "../state/types";
import { FP } from "../styles/tokens";
import { Icon } from "./ui/icons";
import styles from "./Toasts.module.scss";

const AUTO_DISMISS_MS = 3500;

function ToastCard(props: { toast: Toast; onDismiss: (id: number) => void }): JSX.Element {
  let timer: number | undefined;
  onMount(() => {
    timer = window.setTimeout(() => props.onDismiss(props.toast.id), AUTO_DISMISS_MS);
  });
  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
  });

  return (
    <div class={styles.card}>
      <div class={styles.iconWrap}>
        <Icon kind="warn" color={FP.coralInk} size={14} />
      </div>
      <div class={styles.message}>{props.toast.message}</div>
      <button
        type="button"
        class={styles.close}
        title="Dismiss"
        aria-label="Dismiss"
        onClick={() => props.onDismiss(props.toast.id)}
      >
        <Icon kind="close" color={FP.subSoft} size={13} />
      </button>
    </div>
  );
}

export function Toasts(props: { toasts: () => Toast[]; onDismiss: (id: number) => void }): JSX.Element {
  return (
    <div class={styles.stack}>
      <For each={props.toasts()}>
        {(toast) => <ToastCard toast={toast} onDismiss={(id) => props.onDismiss(id)} />}
      </For>
    </div>
  );
}
