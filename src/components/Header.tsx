import type { JSX } from "solid-js";
import { Icon, type IconKind } from "./ui/icons";
import { Sound, Gear } from "./ui/header-icons";
import styles from "./Header.module.scss";

const ICON_COLOR = "#FFFFFF";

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
  const pill = (
    icon: IconKind,
    label: string,
    value: () => string,
    onClick: () => void,
    adaptive = false,
  ) => (
    <div classList={{ [styles.pill]: true, [styles.adaptive]: adaptive }}>
      <span class={styles.pillLabel}>{label}</span>
      <button type="button" class={styles.badge} onClick={onClick}>
        <Icon kind={icon} color={ICON_COLOR} size={24} />
        <span class={styles.pillValue}>{value()}</span>
        <span class={styles.pillIcon}>
          <Icon kind="chev-r" color={ICON_COLOR} size={24} />
        </span>
      </button>
    </div>
  );

  return (
    <header data-testid="app-header" class={styles.header}>
      <h1 class={styles.dateTime}>
        {pill("globe", "This is", () => props.worldName(), () => props.onOpenWorlds())}
        {pill("calendar", "Today is", () => props.dateText(), () => props.onOpenDatePicker(), true)}
      </h1>

      <div role="toolbar" aria-label="Main actions" class={styles.actions}>
        <button
          type="button"
          classList={{ [styles.button]: true, [styles.transparent]: !props.soundOn() }}
          aria-label={`turn sound ${props.soundOn() ? "off" : "on"}`}
          onClick={() => props.onToggleSound()}
        >
          <Sound />
        </button>

        <button
          type="button"
          classList={{ [styles.button]: true, [styles.transparent]: true }}
          aria-label="settings"
          onClick={() => props.onOpenSettings()}
        >
          <Gear />
        </button>
      </div>
    </header>
  );
}
