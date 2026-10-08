import { For, Show } from "solid-js";
import type { EventColor } from "../../state/types";
import { EVENT_PALETTE } from "../../styles/tokens";
import { CheckIcon } from "./icon/glyphs/check";
import styles from "./Swatches.module.scss";

type SwatchesProps = {
  selected: EventColor;
  onSelect: (color: EventColor) => void;
};

export function Swatches(props: SwatchesProps) {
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
                <CheckIcon color={swatch.text} size="small" />
              </div>
            </Show>
          </button>
        )}
      </For>
    </div>
  );
}
