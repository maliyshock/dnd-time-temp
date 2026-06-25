// ClockBlock — ported from the clock column of SkyMock
// (design/project/mock-shared.jsx:300-322) with finalDay clock metrics from
// design/project/final-scenes.jsx:35-38. Big tabular clock, date line, and a
// running/paused status pill (yellow dot: round = flowing, square = paused).
//
// Fredoka has no tabular-figures feature, so `tabular-nums` does nothing and
// the clock's text width would change every second — re-centering the whole
// planet+clock row (visible jitter). The clock therefore renders each digit
// in a fixed-width slot (1ch = the advance of "0"), keeping its total width
// constant per time format.

import { createMemo, Index, type JSX } from "solid-js";
import { FP } from "../styles/tokens";

const CLOCK_SHADOW_DAY = "0 3px 0 rgba(40,110,160,0.45)";
const CLOCK_SHADOW_NIGHT = "0 3px 0 rgba(10,20,50,0.6)"; // finalNight.clockShadow
const TEXT_COLOR = "rgba(255,255,255,0.95)";
const PILL_BORDER = "rgba(255,255,255,0.55)";
const DOT_COLOR = "#FFD66B";

export function ClockBlock(props: {
  clock: () => string;
  date: () => string;
  running: () => boolean;
  night?: () => boolean;
}): JSX.Element {
  const chars = createMemo(() => props.clock().split(""));
  return (
    <div data-testid="clock-block">
      <div
        style={{
          // Display font: matches the time-tracker clock (.clocks__display →
          // --font-dyna). The date line and status pill below stay on Fredoka.
          "font-family": FP.fontDisplay,
          "font-size": "66px",
          "line-height": "1",
          color: "#FFFFFF",
          "text-shadow": props.night?.() ? CLOCK_SHADOW_NIGHT : CLOCK_SHADOW_DAY,
          "letter-spacing": "1.5px",
          "font-weight": "600",
          "white-space": "nowrap",
        }}
      >
        <Index each={chars()}>
          {(ch) => (
            <span
              style={{
                display: "inline-block",
                width: /\d/.test(ch()) ? "1ch" : undefined,
                "text-align": "center",
              }}
            >
              {ch() === " " ? " " : ch()}
            </span>
          )}
        </Index>
      </div>
      <div
        style={{
          "margin-top": "12px",
          "font-family": FP.font,
          "font-size": "16px",
          color: TEXT_COLOR,
          "letter-spacing": "0.3px",
        }}
      >
        {props.date()}
      </div>
      <div
        style={{
          "margin-top": "14px",
          display: "inline-flex",
          "align-items": "center",
          gap: "8px",
          "font-family": FP.font,
          "font-size": "12px",
          color: TEXT_COLOR,
          border: `1px solid ${PILL_BORDER}`,
          "border-radius": "999px",
          padding: "5px 12px",
          "white-space": "nowrap",
        }}
      >
        <span
          style={{
            width: "8px",
            height: "8px",
            "border-radius": props.running() ? "50%" : "1px",
            background: DOT_COLOR,
          }}
        />
        <span>{props.running() ? "time flows · space to pause" : "paused · space to play"}</span>
      </div>
    </div>
  );
}
