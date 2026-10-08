import type { JSX } from "solid-js";
import { store } from "../state/appStore";
import { clocksStore } from "../state/clocksStore";
import { dialogStore } from "../state/dialogStore";
import { formatDateLong } from "../utils/calendar";
import { Icon } from "./ui/icon/Icon";
import { Pill } from "./ui/Pill";
import styles from "./Header.module.scss";

export function Header(): JSX.Element {
  return (
    <header data-testid="app-header" class={styles.header}>
      <h1 class={styles.dateTime}>
        <Pill icon="globe" size="huge" value={store.activeWorld().name} onClick={() => dialogStore.setActive("worlds")}>
          This is
        </Pill>
        <Pill icon="calendar" size="huge" value={formatDateLong(clocksStore.nowSec())} onClick={() => dialogStore.setActive("dateTime")} adaptive>
          Today is
        </Pill>
      </h1>

      <div role="toolbar" aria-label="Main actions" class={styles.actions}>
        <button
          type="button"
          classList={{ [styles.button]: true, [styles.transparent]: true }}
          aria-label="settings"
          onClick={() => dialogStore.setActive("settings")}
        >
          <Icon variant="gear" size="huge" color="currentColor" />
        </button>
      </div>
    </header>
  );
}
