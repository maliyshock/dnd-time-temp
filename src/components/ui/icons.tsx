// Icon set — MiniIcon (design/project/mock-shared.jsx:116-178) and FIcon
// (design/project/final-ui.jsx:36-93) merged. Geometry ported verbatim;
// "sound-off" is the sound speaker polygon with a small × in place of the wave.

import type { JSX } from "solid-js";
import { FP } from "../../styles/tokens";

export type IconKind =
  | "globe"
  | "calendar"
  | "sound"
  | "sound-off"
  | "gear"
  | "compass"
  | "scroll"
  | "swords"
  | "cake"
  | "pencil"
  | "trash"
  | "close"
  | "check"
  | "dice"
  | "chev-l"
  | "chev-r"
  | "warn";

export function Icon(props: { kind: IconKind; color?: string; size?: number }) {
  const c = () => props.color ?? FP.sub;

  const shape = (): JSX.Element => {
    switch (props.kind) {
      // ---- MiniIcon set: 1.5px stroke, round caps ----
      case "globe":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="6" />
            <ellipse cx="8" cy="8" rx="2.6" ry="6" />
            <line x1="2" y1="8" x2="14" y2="8" />
          </g>
        );
      case "calendar":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
            <line x1="2.5" y1="6.5" x2="13.5" y2="6.5" />
            <line x1="5.5" y1="2" x2="5.5" y2="4.5" />
            <line x1="10.5" y1="2" x2="10.5" y2="4.5" />
          </g>
        );
      case "sound":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <polygon points="3,6 6,6 9,3.5 9,12.5 6,10 3,10" fill={c()} stroke="none" />
            <path d="M11 5.5 Q13 8 11 10.5" />
          </g>
        );
      case "sound-off":
        // Speaker + a small × in place of the wave (conventional mute glyph).
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <polygon points="3,6 6,6 9,3.5 9,12.5 6,10 3,10" fill={c()} stroke="none" />
            <line x1="10.5" y1="6.5" x2="13.5" y2="9.5" />
            <line x1="13.5" y1="6.5" x2="10.5" y2="9.5" />
          </g>
        );
      case "gear":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="3.2" />
            <line x1="8" y1="1.5" x2="8" y2="4" />
            <line x1="8" y1="12" x2="8" y2="14.5" />
            <line x1="1.5" y1="8" x2="4" y2="8" />
            <line x1="12" y1="8" x2="14.5" y2="8" />
          </g>
        );
      case "compass":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="6" />
            <polygon points="8,4.5 9.6,9.6 8,8.6 6.4,9.6" fill={c()} stroke="none" />
          </g>
        );
      case "scroll":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="3.5" y="3" width="9" height="10" rx="1.5" />
            <line x1="6" y1="6" x2="10" y2="6" />
            <line x1="6" y1="8.5" x2="10" y2="8.5" />
          </g>
        );
      case "swords":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <line x1="3.5" y1="3.5" x2="12.5" y2="12.5" />
            <line x1="12.5" y1="3.5" x2="3.5" y2="12.5" />
            <line x1="4.5" y1="11" x2="6" y2="12.5" />
            <line x1="10" y1="12.5" x2="11.5" y2="11" />
          </g>
        );
      case "cake":
        return (
          <g stroke={c()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="3" y="7" width="10" height="6" rx="1.5" />
            <line x1="8" y1="7" x2="8" y2="4.5" />
            <circle cx="8" cy="3.2" r="1" fill={c()} stroke="none" />
          </g>
        );
      // ---- FIcon set: 1.6px stroke, round caps + joins ----
      case "pencil":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="13" x2="5.5" y2="12.4" />
            <line x1="3.6" y1="10.5" x2="3" y2="13" />
            <line x1="3.6" y1="10.5" x2="11" y2="3" />
            <line x1="5.5" y1="12.4" x2="13" y2="5" />
            <line x1="11" y1="3" x2="13" y2="5" />
          </g>
        );
      case "trash":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="5" width="8" height="9" rx="1.5" />
            <line x1="2.5" y1="5" x2="13.5" y2="5" />
            <line x1="6.5" y1="2.5" x2="9.5" y2="2.5" />
            <line x1="6.5" y1="7.5" x2="6.5" y2="11.5" />
            <line x1="9.5" y1="7.5" x2="9.5" y2="11.5" />
          </g>
        );
      case "close":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="4" y1="4" x2="12" y2="12" />
            <line x1="12" y1="4" x2="4" y2="12" />
          </g>
        );
      case "check":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3.5,8.5 6.5,11.5 12.5,4.5" />
          </g>
        );
      case "dice":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2.5" y="2.5" width="11" height="11" rx="3" />
            <circle cx="5.8" cy="5.8" r="1" fill={c()} stroke="none" />
            <circle cx="10.2" cy="10.2" r="1" fill={c()} stroke="none" />
            <circle cx="8" cy="8" r="1" fill={c()} stroke="none" />
          </g>
        );
      case "chev-l":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="10,3.5 5.5,8 10,12.5" />
          </g>
        );
      case "chev-r":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6,3.5 10.5,8 6,12.5" />
          </g>
        );
      case "warn":
        return (
          <g stroke={c()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="8" cy="8" r="6.5" />
            <line x1="8" y1="4.8" x2="8" y2="8.8" />
            <circle cx="8" cy="11.2" r="0.9" fill={c()} stroke="none" />
          </g>
        );
    }
  };

  return (
    <svg width={props.size ?? 15} height={props.size ?? 15} viewBox="0 0 16 16">
      {shape()}
    </svg>
  );
}
