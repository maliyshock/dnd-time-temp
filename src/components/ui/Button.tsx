// Button — ported from FBtn (design/project/final-ui.jsx:97-112), as a real
// <button> with subtle press feedback.

import type { JSX } from "solid-js";
import { FP } from "../../styles/tokens";

const PRESS_CLASS = "ui-btn";

if (typeof document !== "undefined" && !document.getElementById("ui-btn-styles")) {
  const el = document.createElement("style");
  el.id = "ui-btn-styles";
  el.textContent = `.${PRESS_CLASS}:active:not(:disabled){transform:translateY(1px);}`;
  document.head.appendChild(el);
}

type ButtonKind = "primary" | "secondary" | "ghost" | "danger";

const KIND_STYLES: Record<ButtonKind, { background: string; color: string; shadow: string }> = {
  primary: { background: FP.yellow, color: FP.yellowInk, shadow: FP.shadow },
  secondary: { background: FP.chip, color: FP.primaryDeep, shadow: "none" },
  ghost: { background: "transparent", color: FP.sub, shadow: "none" },
  danger: { background: FP.chipCoral, color: FP.coralInk, shadow: "none" },
};

export function Button(props: {
  kind?: ButtonKind;
  small?: boolean;
  wide?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  children: JSX.Element;
}) {
  const kind = () => KIND_STYLES[props.kind ?? "secondary"];
  return (
    <button
      class={PRESS_CLASS}
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={() => props.onClick?.()}
      style={{
        display: "inline-flex",
        "align-items": "center",
        "justify-content": "center",
        gap: "7px",
        "font-family": FP.font,
        "font-weight": "600",
        "font-size": props.small ? "12.5px" : "14px",
        "border-radius": "999px",
        padding: props.small ? "6px 14px" : "10px 20px",
        width: props.wide ? "100%" : "auto",
        "box-sizing": "border-box",
        "white-space": "nowrap",
        background: kind().background,
        color: kind().color,
        "box-shadow": kind().shadow,
        opacity: props.disabled ? "0.55" : "1",
        cursor: props.disabled ? "default" : "pointer",
      }}
    >
      {props.children}
    </button>
  );
}
