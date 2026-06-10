// StepsPanel — the ⌘-held time-step overlay. Ported from TimeStepsPanel
// (design/project/mock-shared.jsx:229-276) with live chip buttons from
// StepsPanel (design/project/planet-demo-app.jsx:51-84) and finalDay.steps
// colors (design/project/final-scenes.jsx:64-70). Every chip steps time by
// ±n×unit seconds and beeps (spec §4.5.2).

import { For, type JSX } from "solid-js";
import { FP } from "../styles/tokens";
import { SEC_PER_DAY, SEC_PER_HOUR, SEC_PER_MIN } from "../lib/calendar";
import { timeBeep } from "../audio/sfx";

const CHIP_CLASS = "steps-chip";

if (typeof document !== "undefined" && !document.getElementById("steps-chip-styles")) {
  const el = document.createElement("style");
  el.id = "steps-chip-styles";
  el.textContent = `.${CHIP_CLASS}:active{transform:translateY(1px);}`;
  document.head.appendChild(el);
}

// finalDay.steps (final-scenes.jsx:64-70).
const STEPS = {
  bg: "rgba(255,255,255,0.94)",
  shadow: "0 3px 0 rgba(40,110,160,0.25)",
  divider: "rgba(110,165,200,0.3)",
  label: "#7FA3BB",
  plusBg: "#EAF5FC",
  plusText: "#2B6A93",
  minusBg: "#FDEEE9",
  minusText: "#B85C44",
  keyBg: "#2B6A93",
  keyText: "#FFFFFF",
} as const;

interface StepGroup {
  label: string;
  unit: number;
  steps: number[];
}

const GROUPS: StepGroup[] = [
  { label: "Seconds", unit: 1, steps: [1, 6, 30] },
  { label: "Minutes", unit: SEC_PER_MIN, steps: [1, 5, 15, 30] },
  { label: "Hours", unit: SEC_PER_HOUR, steps: [1, 4, 8, 12] },
  { label: "Days", unit: SEC_PER_DAY, steps: [1, 7, 15, 30] },
];

export function StepsPanel(props: { onStep: (deltaSec: number) => void }): JSX.Element {
  const step = (deltaSec: number) => {
    props.onStep(deltaSec);
    timeBeep();
  };

  const chip = (n: number, unit: number, minus: boolean) => (
    <button
      type="button"
      class={CHIP_CLASS}
      onClick={() => step((minus ? -n : n) * unit)}
      style={{
        padding: "4px 9px",
        "border-radius": "999px",
        "font-size": "11.5px",
        "font-weight": "600",
        "font-family": FP.font,
        background: minus ? STEPS.minusBg : STEPS.plusBg,
        color: minus ? STEPS.minusText : STEPS.plusText,
        "font-variant-numeric": "tabular-nums",
        "white-space": "nowrap",
        cursor: "pointer",
      }}
    >
      {minus ? `−${n}` : `+${n}`}
    </button>
  );

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "16px",
        transform: "translateX(-50%)",
        "z-index": 20,
        background: STEPS.bg,
        "border-radius": "20px",
        padding: "14px 20px",
        "box-shadow": STEPS.shadow,
        display: "flex",
        "align-items": "stretch",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "-11px",
          left: "18px",
          display: "flex",
          "align-items": "center",
          gap: "6px",
          background: STEPS.keyBg,
          color: STEPS.keyText,
          "border-radius": "8px",
          padding: "3px 9px",
          "font-size": "11px",
          "font-weight": "700",
          "font-family": FP.font,
          "box-shadow": STEPS.shadow,
        }}
      >
        ⌘ held · step time
      </div>
      <For each={GROUPS}>
        {(g, gi) => (
          <div
            style={{
              padding: "2px 16px",
              "border-left": gi() > 0 ? `1px solid ${STEPS.divider}` : "none",
              display: "flex",
              "flex-direction": "column",
              gap: "7px",
            }}
          >
            <div
              style={{
                "font-size": "10.5px",
                "font-weight": "700",
                "letter-spacing": "0.8px",
                "text-transform": "uppercase",
                color: STEPS.label,
                "font-family": FP.font,
              }}
            >
              {g.label}
            </div>
            <div style={{ display: "flex", gap: "5px" }}>
              <For each={g.steps}>{(n) => chip(n, g.unit, false)}</For>
            </div>
            <div style={{ display: "flex", gap: "5px" }}>
              <For each={g.steps}>{(n) => chip(n, g.unit, true)}</For>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}
