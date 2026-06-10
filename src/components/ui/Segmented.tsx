// Segmented control — ported from FSegmented (design/project/final-ui.jsx:206-223),
// each option a real <button>; selected option is a white pill with shadow.

import { For } from "solid-js";
import { FP } from "../../styles/tokens";

export function Segmented(props: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  small?: boolean;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        background: FP.chip,
        "border-radius": "999px",
        padding: "3px",
        "font-family": FP.font,
      }}
    >
      <For each={props.options}>
        {(o) => (
          <button
            type="button"
            onClick={() => props.onChange(o)}
            style={{
              padding: props.small ? "4px 12px" : "6px 16px",
              "border-radius": "999px",
              "font-size": props.small ? "12px" : "13px",
              "font-weight": "600",
              "font-family": "inherit",
              background: o === props.value ? "#FFFFFF" : "transparent",
              color: o === props.value ? FP.primaryDeep : FP.sub,
              "box-shadow": o === props.value ? "0 1px 3px rgba(40,90,140,0.25)" : "none",
            }}
          >
            {o}
          </button>
        )}
      </For>
    </div>
  );
}
