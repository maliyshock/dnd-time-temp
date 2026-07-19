import { type JSX } from "solid-js";
import styles from "./Toolbar.module.scss";

// Concave quarter-circle that fills the notch between a rounded toolbar tab and
// the flat frosted body, so the tab reads as chrome attached to the panel.
type RoundCornerProps = {
  flip?: boolean;
};

function RoundCorner(props: RoundCornerProps): JSX.Element {
  return (
    <span class={styles.corner} classList={{ [styles.cornerFlip]: props.flip }} aria-hidden="true">
      <svg viewBox="0 0 25 25" fill="none">
        <path fill="currentColor" d="M25 25H0c13.807 0 25-11.193 25-25v25Z" />
      </svg>
    </span>
  );
}

type ToolbarProps = {
  children: JSX.Element;
};

export function Toolbar(props: ToolbarProps): JSX.Element {
  return (
    <div class={styles.toolbarWrap}>
      <RoundCorner />
      <div class={styles.toolbar} role="toolbar">
        {props.children}
      </div>
      <RoundCorner flip />
    </div>
  );
}
