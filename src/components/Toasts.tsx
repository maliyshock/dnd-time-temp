import { For, onCleanup, onMount, type JSX } from "solid-js";
import type { Toast } from "../state/types";
import { FP } from "../styles/tokens";
import { WarnIcon } from "./ui/icon/glyphs/warn";
import { CloseIcon } from "./ui/icon/glyphs/close";
import { TOAST_AUTO_DISMISS_MS } from "../constants/toast";
import styles from "./Toasts.module.scss";

type ToastCardProps = {
  toast: Toast;
  onDismiss: (id: number) => void;
};

function ToastCard(props: ToastCardProps): JSX.Element {
  let timer: number | undefined;

  onMount(() => {
    timer = window.setTimeout(() => props.onDismiss(props.toast.id), TOAST_AUTO_DISMISS_MS);
  });
  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
  });

  return (
    <div class={styles.card}>
      <div class={styles.iconWrap}>
        <WarnIcon color={FP.coralInk} size="s14" />
      </div>
      <div class={styles.message}>{props.toast.message}</div>
      <button
        type="button"
        class={styles.close}
        title="Dismiss"
        aria-label="Dismiss"
        onClick={() => props.onDismiss(props.toast.id)}
      >
        <CloseIcon color={FP.subSoft} size="s14" />
      </button>
    </div>
  );
}

type ToastsProps = {
  toasts: () => Toast[];
  onDismiss: (id: number) => void;
};

export function Toasts(props: ToastsProps): JSX.Element {
  return (
    <div class={styles.stack}>
      <For each={props.toasts()}>
        {(toast) => <ToastCard toast={toast} onDismiss={(id) => props.onDismiss(id)} />}
      </For>
    </div>
  );
}
