// SettingsDrawer — right-anchored 340px panel (design/project/final-ui.jsx:428-455).
// Time format with a live example, star/sun toggles, track label
// mode, Close button and a "Cookie settings" link.

import { Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import type { Settings, TimeFormat } from "../../state/types";
import { formatClockShort } from "../../utils/calendar";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { CloseIcon } from "../ui/icon/glyphs/close";
import { Segmented } from "../ui/Segmented";
import { Toggle } from "../ui/Toggle";
import styles from "./SettingsDrawer.module.scss";

type RowProps = {
  label: string;
  hint?: JSX.Element;
  children: JSX.Element;
};

function Row(props: RowProps): JSX.Element {
  return (
    <div class={styles.row}>
      <div class={styles.rowMain}>
        <div class={styles.rowLabel}>{props.label}</div>
        {props.children}
      </div>
      <Show when={props.hint}>
        <div class={styles.rowHint}>{props.hint}</div>
      </Show>
    </div>
  );
}

type SettingsDrawerProps = {
  settings: Settings;
  nowSec: () => number;
  onSet: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  onCookieSettings: () => void;
  onClose: () => void;
};

export function SettingsDrawer(props: SettingsDrawerProps): JSX.Element {
  return (
    <Modal align="right" onClose={() => props.onClose()}>
      <div class={styles.panel}>
        <div class={styles.header}>
          <div class={styles.title}>Settings</div>
          <IconBtn title="Close" onClick={() => props.onClose()}>
            <CloseIcon color={FP.primaryDeep} size="small" />
          </IconBtn>
        </div>

        <Row
          label="Time format"
          hint={<>Example: {formatClockShort(props.nowSec(), props.settings.timeFormat)}</>}
        >
          <Segmented
            options={["12h", "24h"]}
            value={props.settings.timeFormat}
            onChange={(value) => props.onSet("timeFormat", value as TimeFormat)}
            small
          />
        </Row>

        <Row label="Show stars" hint="Stars appear at night and fade by morning.">
          <Toggle on={props.settings.showStars} onChange={(value) => props.onSet("showStars", value)} />
        </Row>

        <Row label="Show sun">
          <Toggle on={props.settings.showSun} onChange={(value) => props.onSet("showSun", value)} />
        </Row>

        <div class={styles.spacer} />

        <Button kind="secondary" wide onClick={() => props.onClose()}>
          Close
        </Button>
        <button type="button" class={styles.cookieLink} onClick={() => props.onCookieSettings()}>
          Cookie settings
        </button>
      </div>
    </Modal>
  );
}
