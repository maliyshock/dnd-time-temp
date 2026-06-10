// Toasts — top-center notification stack (design/project/final-ui.jsx:489-515,
// spec §4.7.4). White cards with a coral warn chip; drop in from the top and
// auto-dismiss after 3.5 s (or on the close button).

import { For, onCleanup, onMount, type JSX } from "solid-js";
import type { Toast } from "../state/types";
import { FP } from "../styles/tokens";
import { Icon } from "./ui/icons";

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
    <div
      style={{
        display: "flex",
        "align-items": "center",
        gap: "10px",
        background: FP.panel,
        "border-radius": "16px",
        "box-shadow": FP.shadowFloat,
        padding: "12px 16px",
        "font-family": FP.font,
        width: "380px",
        "box-sizing": "border-box",
        animation: "toast-drop 0.2s ease",
      }}
    >
      <div
        style={{
          width: "28px",
          height: "28px",
          "border-radius": "50%",
          background: FP.chipCoral,
          "flex-shrink": "0",
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
        }}
      >
        <Icon kind="warn" color={FP.coralInk} size={14} />
      </div>
      <div style={{ flex: "1", "font-size": "13px", "font-weight": "600", color: FP.ink }}>
        {props.toast.message}
      </div>
      <button
        type="button"
        title="Dismiss"
        aria-label="Dismiss"
        onClick={() => props.onDismiss(props.toast.id)}
        style={{ display: "flex", "align-items": "center", "justify-content": "center" }}
      >
        <Icon kind="close" color={FP.subSoft} size={13} />
      </button>
    </div>
  );
}

export function Toasts(props: { toasts: () => Toast[]; onDismiss: (id: number) => void }): JSX.Element {
  return (
    <div
      style={{
        position: "fixed",
        top: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        "z-index": "1100",
        display: "flex",
        "flex-direction": "column",
        "align-items": "center",
        gap: "10px",
      }}
    >
      <For each={props.toasts()}>
        {(t) => <ToastCard toast={t} onDismiss={(id) => props.onDismiss(id)} />}
      </For>
    </div>
  );
}
