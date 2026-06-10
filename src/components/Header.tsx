// Header — ported from HeaderMock (design/project/mock-shared.jsx:182-225)
// with day/night theme values from design/project/final-scenes.jsx
// (finalDay.header / finalNight.header). 64px translucent bar over the sky:
// logo, world + date pills, spacer, sound + settings round icon buttons.

import type { JSX } from "solid-js";
import { FP } from "../styles/tokens";
import { Icon, type IconKind } from "./ui/icons";

const HOVER_CLASS = "hdr-btn";

if (typeof document !== "undefined" && !document.getElementById("hdr-btn-styles")) {
  const el = document.createElement("style");
  el.id = "hdr-btn-styles";
  el.textContent =
    `.${HOVER_CLASS}{transition:transform 0.15s ease;}` +
    `.${HOVER_CLASS}:hover{transform:translateY(-1px);}`;
  document.head.appendChild(el);
}

// finalDay.header / finalNight.header (final-scenes.jsx:39-44, 86-90).
const THEME = {
  day: {
    bg: "rgba(255,255,255,0.25)",
    border: "1px solid rgba(255,255,255,0.35)",
    pillShadow: "0 2px 0 rgba(40,110,160,0.25)",
  },
  night: {
    bg: "rgba(10,18,50,0.35)",
    border: "1px solid rgba(255,255,255,0.12)",
    pillShadow: "0 2px 0 rgba(5,15,40,0.5)",
  },
} as const;

const PILL_BG = "#FFFFFF";
const PILL_TEXT = "#2B6A93";
const PILL_BORDER = "#FFFFFF";
const ICON_COLOR = "#3D9BE0";
const LOGO_COLOR = "#1E5379";

export function Header(props: {
  worldName: () => string;
  dateText: () => string;
  night: () => boolean;
  soundOn: () => boolean;
  onOpenWorlds: () => void;
  onOpenDatePicker: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}): JSX.Element {
  const theme = () => (props.night() ? THEME.night : THEME.day);

  const pill = (icon: IconKind, text: () => string, onClick: () => void) => (
    <button
      type="button"
      class={HOVER_CLASS}
      onClick={onClick}
      style={{
        display: "flex",
        "align-items": "center",
        gap: "8px",
        padding: "7px 14px",
        "border-radius": "999px",
        background: PILL_BG,
        color: PILL_TEXT,
        border: `1px solid ${PILL_BORDER}`,
        "font-family": FP.font,
        "font-size": "13.5px",
        "font-weight": "500",
        "box-shadow": theme().pillShadow,
        "white-space": "nowrap",
        cursor: "pointer",
      }}
    >
      <Icon kind={icon} color={ICON_COLOR} size={15} />
      <span>{text()}</span>
    </button>
  );

  const iconBtn = (icon: () => IconKind, title: string, onClick: () => void) => (
    <button
      type="button"
      class={HOVER_CLASS}
      title={title}
      aria-label={title}
      onClick={onClick}
      style={{
        width: "34px",
        height: "34px",
        "border-radius": "999px",
        display: "flex",
        "align-items": "center",
        "justify-content": "center",
        background: PILL_BG,
        border: `1px solid ${PILL_BORDER}`,
        "box-shadow": theme().pillShadow,
        cursor: "pointer",
      }}
    >
      <Icon kind={icon()} color={ICON_COLOR} size={16} />
    </button>
  );

  return (
    <div
      style={{
        height: "64px",
        display: "flex",
        "align-items": "center",
        gap: "10px",
        padding: "0 24px",
        position: "relative",
        "z-index": 5,
        background: theme().bg,
        "border-bottom": theme().border,
      }}
    >
      <div
        style={{
          "font-family": FP.font,
          "font-size": "17px",
          color: LOGO_COLOR,
          "font-weight": "600",
          "margin-right": "8px",
        }}
      >
        DND&nbsp;Time
      </div>
      {pill("globe", () => `This is ${props.worldName()}`, () => props.onOpenWorlds())}
      {pill("calendar", () => `Today is ${props.dateText()}`, () => props.onOpenDatePicker())}
      <div style={{ flex: "1" }} />
      <div style={{ display: "flex", gap: "8px" }}>
        {iconBtn(() => (props.soundOn() ? "sound" : "sound-off"), "Toggle sound", () => props.onToggleSound())}
        {iconBtn(() => "gear", "Settings", () => props.onOpenSettings())}
      </div>
    </div>
  );
}
