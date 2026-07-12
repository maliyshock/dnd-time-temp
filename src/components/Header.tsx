import type { JSX } from "solid-js";
import type { IconComponent } from "./ui/icon/IconFrame";
import { GlobeIcon } from "./ui/icon/glyphs/globe";
import { CalendarIcon } from "./ui/icon/glyphs/calendar";
import { ChevronRightIcon } from "./ui/icon/glyphs/chevron-right";
import { Gear } from "./ui/header-icons";
import styles from "./Header.module.scss";

const ICON_COLOR = "#FFFFFF";

export function Header(props: {
  worldName: () => string;
  dateText: () => string;
  night: () => boolean;
  onOpenWorlds: () => void;
  onOpenDatePicker: () => void;
  onOpenSettings: () => void;
}): JSX.Element {

  // TODO: should be a component
  const pill = (
    PillIcon: IconComponent,
    label: string,
    value: () => string,
    onClick: () => void,
    adaptive = false,
  ) => (
    <div classList={{ [styles.pill]: true, [styles.adaptive]: adaptive }}>
      <span class={styles.pillLabel}>{label}</span>
      <button type="button" class={styles.badge} onClick={onClick}>
        <PillIcon color={ICON_COLOR} size="s24" />
        <span class={styles.pillValue}>{value()}</span>
        <span class={styles.pillIcon}>
          <ChevronRightIcon color={ICON_COLOR} size="s24" />
        </span>
      </button>
    </div>
  );

  return (
    <header data-testid="app-header" class={styles.header}>
      <h1 class={styles.dateTime}>
        {pill(GlobeIcon, "This is", () => props.worldName(), () => props.onOpenWorlds())}
        {pill(CalendarIcon, "Today is", () => props.dateText(), () => props.onOpenDatePicker(), true)}
      </h1>

      <div role="toolbar" aria-label="Main actions" class={styles.actions}>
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
