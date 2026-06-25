// 64px translucent bar over the sky: logo, world + date pills, spacer,
// sound + settings icon buttons. Styling in Header.module.scss.

import type { JSX } from "solid-js";
import { FP } from "../styles/tokens";
import { Icon, type IconKind } from "./ui/icons";
import s from "./Header.module.scss";

const ICON_COLOR = FP.primary;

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
  const pill = (icon: IconKind, text: () => string, onClick: () => void) => (
    <button type="button" class={s.pill} onClick={onClick}>
      <Icon kind={icon} color={ICON_COLOR} size={15} />
      <span>{text()}</span>
    </button>
  );

  const iconBtn = (icon: () => IconKind, title: string, onClick: () => void) => (
    <button type="button" class={s.iconBtn} title={title} aria-label={title} onClick={onClick}>
      <Icon kind={icon()} color={ICON_COLOR} size={16} />
    </button>
  );

  return (
    <div
      data-testid="app-header"
      classList={{ [s.root]: true, [s.night]: props.night() }}
    >
      <div class={s.logo}>DND&nbsp;Time</div>
      {pill("globe", () => `This is ${props.worldName()}`, () => props.onOpenWorlds())}
      {pill("calendar", () => `Today is ${props.dateText()}`, () => props.onOpenDatePicker())}
      <div class={s.spacer} />
      <div class={s.actions}>
        {iconBtn(() => (props.soundOn() ? "sound" : "sound-off"), "Toggle sound", () => props.onToggleSound())}
        {iconBtn(() => "gear", "Settings", () => props.onOpenSettings())}
      </div>
    </div>
  );
}
