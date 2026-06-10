// Select — ported from FSelect (design/project/final-ui.jsx:161-176), as a real
// <select> (appearance: none) with the design chevron drawn on top.

import { For, Show } from "solid-js";
import { FP } from "../../styles/tokens";
import { FIELD_CLASS, Label } from "./Input";

export function Select(props: {
  label?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ "font-family": FP.font }}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <div style={{ position: "relative" }}>
        <select
          class={FIELD_CLASS}
          value={props.value}
          onChange={(e) => props.onChange(e.currentTarget.value)}
          style={{
            width: "100%",
            appearance: "none",
            background: FP.inputBg,
            border: `1.5px solid ${FP.line}`,
            "border-radius": "12px",
            // FSelect box is padding 9px 13px with an inline 12px chevron + 8px
            // gap; the chevron is overlaid here, so reserve 13+12+8 on the right.
            padding: "9px 33px 9px 13px",
            "font-size": "14px",
            "font-weight": "500",
            color: FP.ink,
            "font-family": "inherit",
            cursor: "pointer",
          }}
        >
          <For each={props.options}>{(o) => <option value={o.value}>{o.label}</option>}</For>
        </select>
        <svg
          width="12"
          height="12"
          viewBox="0 0 16 16"
          style={{
            position: "absolute",
            right: "13px",
            top: "50%",
            transform: "translateY(-50%)",
            "pointer-events": "none",
          }}
        >
          <polyline
            points="4,6 8,10.5 12,6"
            stroke={FP.sub}
            stroke-width="1.8"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
