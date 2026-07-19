import type { JSX } from "solid-js";
import { store } from "../state/appStore";
import { clocksStore } from "../state/clocksStore";
import { dialogStore } from "../state/dialogStore";
import { formatDateLong } from "../utils/calendar";
import type { IconComponent } from "./ui/icon/IconFrame";
import { GlobeIcon } from "./ui/icon/glyphs/globe";
import { CalendarIcon } from "./ui/icon/glyphs/calendar";
import { ChevronRightIcon } from "./ui/icon/glyphs/chevron-right";
import { Gear } from "./ui/header-icons";
import styles from "./Header.module.scss";

const ICON_COLOR = "#FFFFFF";

type PillArgs = {
  PillIcon: IconComponent;
  label: string;
  value: () => string;
  onClick: () => void;
  adaptive?: boolean;
};

export function Header(): JSX.Element {
  // TODO: should be a component
  const pill = (args: PillArgs) => (
    <div classList={{ [styles.pill]: true, [styles.adaptive]: args.adaptive ?? false }}>
      <span class={styles.pillLabel}>{args.label}</span>
      <button type="button" class={styles.badge} onClick={args.onClick}>
        <args.PillIcon color={ICON_COLOR} size="s24" />
        <span class={styles.pillValue}>{args.value()}</span>
        <span class={styles.pillIcon}>
          <ChevronRightIcon color={ICON_COLOR} size="s24" />
        </span>
      </button>
    </div>
  );

  return (
    <header data-testid="app-header" class={styles.header}>
      <h1 class={styles.dateTime}>
        {pill({ PillIcon: GlobeIcon, label: "This is", value: () => store.activeWorld().name, onClick: () => dialogStore.setActive("worlds") })}
        {pill({
          PillIcon: CalendarIcon,
          label: "Today is",
          value: () => formatDateLong(clocksStore.nowSec()),
          onClick: () => dialogStore.setActive("dateTime"),
          adaptive: true,
        })}
      </h1>

      <div role="toolbar" aria-label="Main actions" class={styles.actions}>
        <button
          type="button"
          classList={{ [styles.button]: true, [styles.transparent]: true }}
          aria-label="settings"
          onClick={() => dialogStore.setActive("settings")}
        >
          <Gear />
        </button>
      </div>
    </header>
  );
}
