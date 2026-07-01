// Segmented control — ported from FSegmented (design/project/final-ui.jsx:206-223),
// each option a real <button>; selected option is a white pill with shadow.
// Colors read from --seg-* custom properties (with the light defaults as
// fallback) so the control re-themes on a dark surface — e.g. the timeline
// toolbar sets them to the frosted-glass palette.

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
        background: `var(--seg-track-bg, ${FP.chip})`,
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
              background: o === props.value ? "var(--seg-thumb-bg, #FFFFFF)" : "transparent",
              color: o === props.value ? `var(--seg-thumb-ink, ${FP.primaryDeep})` : `var(--seg-ink, ${FP.sub})`,
              "box-shadow":
                o === props.value ? "var(--seg-thumb-shadow, 0 1px 3px rgba(40,90,140,0.25))" : "none",
            }}
          >
            {o}
          </button>
        )}
      </For>
    </div>
  );
}
