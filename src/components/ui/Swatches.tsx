import { For, Show } from "solid-js";
import type { EventColor } from "../../state/types";
import { EVENT_PALETTE } from "../../styles/tokens";
import { Icon } from "./icons";
import styles from "./Swatches.module.scss";

export function Swatches(props: { selected: EventColor; onSelect: (c: EventColor) => void }) {
  return (
    <div class={styles.row}>
      <For each={EVENT_PALETTE}>
        {(c) => (
          <button
            type="button"
            class={styles.swatch}
            classList={{ [styles.selected]: c.name === props.selected }}
            style={{ "--swatch-bg": c.bg }}
            aria-label={c.name}
            title={c.name}
            onClick={() => props.onSelect(c.name)}
          >
            <Show when={c.name === props.selected}>
              <div class={styles.check}>
                <Icon kind="check" color={c.text} size={13} />
              </div>
            </Show>
          </button>
        )}
      </For>
    </div>
  );
}
