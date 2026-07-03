import { For, Show } from "solid-js";
import type { EventColor } from "../../state/types";
import { EVENT_PALETTE } from "../../styles/tokens";
import { Icon } from "./icons";
import styles from "./Swatches.module.scss";

export function Swatches(props: { selected: EventColor; onSelect: (color: EventColor) => void }) {
  return (
    <div class={styles.row}>
      <For each={EVENT_PALETTE}>
        {(swatch) => (
          <button
            type="button"
            class={styles.swatch}
            classList={{ [styles.selected]: swatch.name === props.selected }}
            style={{ "--swatch-bg": swatch.bg }}
            aria-label={swatch.name}
            title={swatch.name}
            onClick={() => props.onSelect(swatch.name)}
          >
            <Show when={swatch.name === props.selected}>
              <div class={styles.check}>
                <Icon kind="check" color={swatch.text} size={13} />
              </div>
            </Show>
          </button>
        )}
      </For>
    </div>
  );
}
