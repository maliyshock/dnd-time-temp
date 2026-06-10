// SettingsDrawer — right-anchored 340px panel (design/project/final-ui.jsx:428-455,
// spec §4.7.2). Time format with a live example, star/sun toggles, track label
// mode, Close button and a "Cookie settings" link.

import { Show, type JSX } from "solid-js";
import type { Settings, TimeFormat, TrackLabelMode } from "../../state/types";
import { FP } from "../../styles/tokens";
import { formatClockShort } from "../../lib/calendar";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { Segmented } from "../ui/Segmented";
import { Toggle } from "../ui/Toggle";

const LINK_CLASS = "sd-cookie-link";

if (typeof document !== "undefined" && !document.getElementById("settings-drawer-styles")) {
  const el = document.createElement("style");
  el.id = "settings-drawer-styles";
  el.textContent = `.${LINK_CLASS}:hover{text-decoration:underline;}`;
  document.head.appendChild(el);
}

function Row(props: { label: string; hint?: JSX.Element; children: JSX.Element }): JSX.Element {
  return (
    <div style={{ padding: "14px 0", "border-bottom": `1px solid ${FP.lineSoft}` }}>
      <div style={{ display: "flex", "align-items": "center", gap: "12px" }}>
        <div style={{ flex: "1", "font-size": "14px", "font-weight": "600", color: FP.ink }}>
          {props.label}
        </div>
        {props.children}
      </div>
      <Show when={props.hint}>
        <div style={{ "font-size": "11.5px", color: FP.subSoft, "margin-top": "5px" }}>{props.hint}</div>
      </Show>
    </div>
  );
}

export function SettingsDrawer(props: {
  settings: Settings;
  nowSec: () => number;
  onSet: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  onCookieSettings: () => void;
  onClose: () => void;
}): JSX.Element {
  return (
    <Modal align="right" onClose={() => props.onClose()}>
      <div
        style={{
          width: "340px",
          background: FP.panel,
          "border-radius": "24px 0 0 24px",
          "box-shadow": FP.shadowFloat,
          "font-family": FP.font,
          padding: "20px 24px",
          "box-sizing": "border-box",
          display: "flex",
          "flex-direction": "column",
        }}
      >
        <div style={{ display: "flex", "align-items": "center", "margin-bottom": "6px" }}>
          <div style={{ flex: "1", "font-size": "18px", "font-weight": "600", color: FP.ink }}>
            Settings
          </div>
          <IconBtn kind="close" title="Close" onClick={() => props.onClose()} />
        </div>

        <Row
          label="Time format"
          hint={<>Example: {formatClockShort(props.nowSec(), props.settings.timeFormat)}</>}
        >
          <Segmented
            options={["12h", "24h"]}
            value={props.settings.timeFormat}
            onChange={(v) => props.onSet("timeFormat", v as TimeFormat)}
            small
          />
        </Row>

        <Row label="Show stars" hint="Stars appear at night and fade by morning.">
          <Toggle on={props.settings.showStars} onChange={(v) => props.onSet("showStars", v)} />
        </Row>

        <Row label="Show sun">
          <Toggle on={props.settings.showSun} onChange={(v) => props.onSet("showSun", v)} />
        </Row>

        <Row label="Track labels" hint="How timeline track names are shown.">
          <Segmented
            options={["full", "icon", "hidden"]}
            value={props.settings.trackLabelMode}
            onChange={(v) => props.onSet("trackLabelMode", v as TrackLabelMode)}
            small
          />
        </Row>

        <div style={{ flex: "1" }} />

        <Button kind="secondary" wide onClick={() => props.onClose()}>
          Close
        </Button>
        <button
          type="button"
          class={LINK_CLASS}
          onClick={() => props.onCookieSettings()}
          style={{
            "align-self": "center",
            "margin-top": "10px",
            "font-size": "11.5px",
            color: FP.subSoft,
            "font-family": "inherit",
            background: "transparent",
          }}
        >
          Cookie settings
        </button>
      </div>
    </Modal>
  );
}
