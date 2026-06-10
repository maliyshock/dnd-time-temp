// Input + Label — ported from FInput / FLabel (design/project/final-ui.jsx:125-159),
// with a real <input> inside the styled box.

import { Show, onMount, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { Icon } from "./icons";

/** Shared class for native form fields: no UA outline, design placeholder color. */
export const FIELD_CLASS = "ui-field";

if (typeof document !== "undefined" && !document.getElementById("ui-field-styles")) {
  const el = document.createElement("style");
  el.id = "ui-field-styles";
  el.textContent =
    `.${FIELD_CLASS}{outline:none;}` +
    `.${FIELD_CLASS}::placeholder{color:${FP.subSoft};opacity:1;}`;
  document.head.appendChild(el);
}

/** FLabel: 11px/700 uppercase, letter-spacing 0.7, sub. */
export function Label(props: { children: JSX.Element }) {
  return (
    <div
      style={{
        "font-size": "11px",
        "font-weight": "700",
        "letter-spacing": "0.7px",
        "text-transform": "uppercase",
        color: FP.sub,
        "margin-bottom": "6px",
        "font-family": FP.font,
      }}
    >
      {props.children}
    </div>
  );
}

export function Input(props: {
  label?: string;
  value: string;
  onInput: (v: string) => void;
  placeholder?: string;
  error?: string;
  suffix?: string;
  type?: string;
  readOnly?: boolean;
  onClick?: () => void;
  autofocus?: boolean;
}) {
  let inputEl: HTMLInputElement | undefined;
  onMount(() => {
    if (props.autofocus) inputEl?.focus();
  });
  return (
    <div style={{ "font-family": FP.font }}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <div
        onClick={() => props.onClick?.()}
        style={{
          display: "flex",
          "align-items": "center",
          gap: "8px",
          background: props.error ? FP.chipCoral : FP.inputBg,
          border: `1.5px solid ${props.error ? FP.coral : FP.line}`,
          "border-radius": "12px",
          padding: "9px 13px",
          cursor: props.onClick ? "pointer" : "auto",
        }}
      >
        <input
          ref={inputEl}
          class={FIELD_CLASS}
          type={props.type ?? "text"}
          value={props.value}
          placeholder={props.placeholder}
          readonly={props.readOnly}
          onInput={(e) => props.onInput(e.currentTarget.value)}
          style={{
            flex: "1",
            "min-width": "0",
            "font-size": "14px",
            "font-weight": "500",
            color: FP.ink,
            background: "transparent",
            border: "none",
            padding: "0",
            "font-family": "inherit",
            cursor: "inherit",
          }}
        />
        <Show when={props.suffix}>
          <span style={{ "font-size": "12px", color: FP.subSoft, "font-weight": "600" }}>{props.suffix}</span>
        </Show>
      </div>
      <Show when={props.error}>
        <div style={{ display: "flex", "align-items": "center", gap: "5px", "margin-top": "5px" }}>
          <Icon kind="warn" color={FP.coralInk} size={12} />
          <span style={{ "font-size": "11.5px", color: FP.coralInk, "font-weight": "600" }}>{props.error}</span>
        </div>
      </Show>
    </div>
  );
}
