import { For, type JSX } from "solid-js";
import type { TrackLabelMode } from "../../../state/types";
import type { IconComponent } from "../../ui/icon/IconFrame";
import { EyeOffIcon } from "../../ui/icon/glyphs/eye-off";
import { EllipsisVerticalIcon } from "../../ui/icon/glyphs/ellipsis-vertical";
import { ListIcon } from "../../ui/icon/glyphs/list";
import { PlusIcon } from "../../ui/icon/glyphs/plus";
import { SignpostIcon } from "../../ui/icon/glyphs/signpost";
import { Toolbar } from "./Toolbar";
import styles from "./TimelineHeader.module.scss";

const LABEL_MODE_TOGGLES: { mode: TrackLabelMode; icon: IconComponent; label: string }[] = [
  { mode: "hidden", icon: EyeOffIcon, label: "Hide labels" },
  { mode: "icon", icon: EllipsisVerticalIcon, label: "Auto labels" },
  { mode: "full", icon: ListIcon, label: "Show labels" },
];

export type TimelineHeaderProps = {
  trackLabelMode: () => TrackLabelMode;
  onSetTrackLabelMode: (mode: TrackLabelMode) => void;
  addMode: () => boolean;
  onSetAddMode: (on: boolean) => void;
  onCenterOnNow: () => void;
};

export function TimelineHeader(props: TimelineHeaderProps): JSX.Element {
  return (
    <header class={styles.toolbarRow}>
      <Toolbar>
        <For each={LABEL_MODE_TOGGLES}>
          {item => (
            <button
              type="button"
              aria-label={item.label}
              aria-pressed={props.trackLabelMode() === item.mode}
              title={item.label}
              onClick={() => props.onSetTrackLabelMode(item.mode)}
              class={styles.toolBtn}
              classList={{
                [styles.toolBtnLabel]: true,
                [styles.toolBtnActive]: props.trackLabelMode() === item.mode,
              }}
            >
              {(() => {
                const Glyph = item.icon;

                return <Glyph color="currentColor" size="medium" />;
              })()}
            </button>
          )}
        </For>
      </Toolbar>
      <Toolbar>
        <button
          type="button"
          aria-label="Add event"
          aria-pressed={props.addMode()}
          title="Add event"
          onClick={() => props.onSetAddMode(!props.addMode())}
          class={styles.toolBtn}
          classList={{ [styles.toolBtnActive]: props.addMode() }}
        >
          <PlusIcon color="currentColor" size="medium" />
        </button>
        <button type="button" aria-label="Center timeline on current time" title="Center on now" onClick={() => props.onCenterOnNow()} class={styles.toolBtn}>
          <SignpostIcon color="currentColor" size="medium" />
        </button>
      </Toolbar>
    </header>
  );
}
