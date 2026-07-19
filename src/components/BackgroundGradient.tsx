import { createMemo, JSX } from "solid-js";
import { skyAt } from "../utils/skymath";
import styles from "./AppShell.module.scss";
import { clocksStore } from "../state/clocksStore";

type AppShellProps = {
  children: JSX.Element;
};

export function BackgroundGradient(props: AppShellProps) {
  const sky = createMemo(() => skyAt(clocksStore.hourOfDay()));

  return (
    <div
      class={styles.shell}
      style={{
        "--sky-top": sky().top,
        "--sky-bot": sky().bot,
        "--sky-ang": `${sky().ang}deg`,
        "--anim-state": clocksStore.running() ? "running" : "paused",
      }}
    >
      {props.children}
    </div>
  );
}
