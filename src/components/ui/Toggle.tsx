// Toggle — ported from FToggle (design/project/final-ui.jsx:191-204), as a real
// <button role="switch">. 42×24 track, 18px knob, 0.15s animation.

import { FP } from "../../styles/tokens";

export function Toggle(props: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.on}
      onClick={() => props.onChange(!props.on)}
      style={{
        width: "42px",
        height: "24px",
        "border-radius": "999px",
        "flex-shrink": "0",
        background: props.on ? FP.primary : "#D7E6F0",
        position: "relative",
        transition: "background 0.15s",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "3px",
          left: props.on ? "21px" : "3px",
          width: "18px",
          height: "18px",
          "border-radius": "50%",
          background: "#FFFFFF",
          "box-shadow": "0 1px 2px rgba(40,90,140,0.3)",
          transition: "left 0.15s",
        }}
      />
    </button>
  );
}
