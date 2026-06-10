// Event hover tooltip — ported from EventTooltip (design/project/final-ui.jsx:517-545).
// Ink card with title / description / time range and a diamond tail, positioned
// absolutely within the chart, above the bar (or below when the bar sits in the
// top track row). Pointer-events are disabled: the tooltip is display-only.

import { Show, type JSX } from "solid-js";
import type { TimeElement, TimeFormat } from "../../state/types";
import { formatClockShort, formatDuration } from "../../lib/calendar";
import { FP } from "../../styles/tokens";

export interface TooltipProps {
  event: TimeElement;
  timeFormat: () => TimeFormat;
  /** Anchor x within the chart (left edge of the card). */
  x: () => number;
  /** Anchor y within the chart: bar top for "above", bar bottom for "below". */
  y: () => number;
  placement: () => "above" | "below";
}

export function Tooltip(props: TooltipProps): JSX.Element {
  const above = () => props.placement() === "above";
  const range = () =>
    `${formatClockShort(props.event.startSec, props.timeFormat())} → ${formatClockShort(
      props.event.startSec + props.event.durSec,
      props.timeFormat(),
    )} · ${formatDuration(props.event.durSec)}`;

  return (
    <div
      style={{
        position: "absolute",
        left: `${props.x()}px`,
        top: `${props.y()}px`,
        width: "0px",
        height: "0px",
        "z-index": "6",
        "pointer-events": "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "0px",
          ...(above() ? { bottom: "9px" } : { top: "9px" }),
          width: "max-content",
          "max-width": "250px",
          background: FP.ink,
          "border-radius": "14px",
          padding: "10px 13px",
          color: "#FFFFFF",
          "font-family": FP.font,
        }}
      >
        <div style={{ "font-size": "12.5px", "font-weight": "600" }}>{props.event.title}</div>
        <Show when={props.event.description !== ""}>
          <div
            style={{
              "font-size": "11.5px",
              "line-height": "1.45",
              opacity: "0.85",
              "margin-top": "3px",
            }}
          >
            {props.event.description}
          </div>
        </Show>
        <div
          style={{
            "font-size": "10.5px",
            opacity: "0.65",
            "margin-top": "5px",
            "font-variant-numeric": "tabular-nums",
          }}
        >
          {range()}
        </div>
        {/* diamond tail */}
        <div
          style={{
            position: "absolute",
            left: "24px",
            ...(above() ? { bottom: "-5px" } : { top: "-5px" }),
            width: "10px",
            height: "10px",
            background: FP.ink,
            transform: "rotate(45deg)",
            "border-radius": "2px",
          }}
        />
      </div>
    </div>
  );
}
