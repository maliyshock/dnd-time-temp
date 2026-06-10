// Swatches — ported from FSwatchRow (design/project/final-ui.jsx:225-243).
// 13 event-color swatches, 24px radius 8; selected = 2.5px primary-deep outline
// (offset 2) + check icon in the swatch's text color.

import { For, Show } from "solid-js";
import type { EventColor } from "../../state/types";
import { EVENT_PALETTE, FP } from "../../styles/tokens";
import { Icon } from "./icons";

export function Swatches(props: { selected: EventColor; onSelect: (c: EventColor) => void }) {
  return (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "7px" }}>
      <For each={EVENT_PALETTE}>
        {(c) => (
          <button
            type="button"
            aria-label={c.name}
            title={c.name}
            onClick={() => props.onSelect(c.name)}
            style={{
              width: "24px",
              height: "24px",
              "border-radius": "8px",
              background: c.bg,
              position: "relative",
              outline: c.name === props.selected ? `2.5px solid ${FP.primaryDeep}` : "none",
              "outline-offset": "2px",
            }}
          >
            <Show when={c.name === props.selected}>
              <div
                style={{
                  position: "absolute",
                  inset: "0",
                  display: "flex",
                  "align-items": "center",
                  "justify-content": "center",
                }}
              >
                <Icon kind="check" color={c.text} size={13} />
              </div>
            </Show>
          </button>
        )}
      </For>
    </div>
  );
}
