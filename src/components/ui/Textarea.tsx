// Textarea — ported from FTextarea (design/project/final-ui.jsx:178-189), as a
// real <textarea>.

import { Show } from "solid-js";
import { FP } from "../../styles/tokens";
import { FIELD_CLASS, Label } from "./Input";

export function Textarea(props: {
  label?: string;
  value: string;
  onInput: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div style={{ "font-family": FP.font }}>
      <Show when={props.label}>
        <Label>{props.label}</Label>
      </Show>
      <textarea
        class={FIELD_CLASS}
        rows={props.rows ?? 3}
        value={props.value}
        placeholder={props.placeholder}
        onInput={(e) => props.onInput(e.currentTarget.value)}
        style={{
          display: "block",
          width: "100%",
          "box-sizing": "border-box",
          background: FP.inputBg,
          border: `1.5px solid ${FP.line}`,
          "border-radius": "12px",
          padding: "10px 13px",
          "min-height": "58px",
          "font-size": "13.5px",
          "line-height": "1.45",
          color: FP.ink,
          "font-weight": "500",
          "font-family": "inherit",
          resize: "none",
        }}
      />
    </div>
  );
}
