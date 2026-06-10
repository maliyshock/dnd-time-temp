// Modal — scrim + animated content container (design-spec §7, §9). Centered
// dialogs pop (scale 0.97 → 1 + fade); align="right" stretches to the right
// edge and slides in (settings drawer). Esc or a click on the scrim closes —
// Esc only acts on the TOPMOST modal so stacked dialogs (e.g. world edit over
// the worlds list) close one at a time. Keyframes live in src/styles/global.css.

import { onCleanup, type JSX } from "solid-js";
import { Portal } from "solid-js/web";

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
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose();
        }}
        style={{
          position: "fixed",
          inset: "0",
          "z-index": "1000",
          background: "rgba(20,50,80,0.35)",
          animation: "scrim-fade 0.18s ease",
          display: "flex",
          "align-items": right() ? "stretch" : "center",
          "justify-content": right() ? "flex-end" : "center",
        }}
      >
        <div
          style={{
            display: "flex",
            "align-items": right() ? "stretch" : "center",
            animation: right() ? "drawer-slide 0.2s ease" : "dialog-pop 0.18s ease",
          }}
        >
          {props.children}
        </div>
      </div>
    </Portal>
  );
}
