import { Show, type JSX } from "solid-js";
import { IconBtn } from "./IconBtn";
import styles from "./Card.module.scss";

const DEFAULT_WIDTH = 440;

export function Card(props: {
  width?: number;
  title: string;
  onClose?: () => void;
  footer?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div class={styles.card} style={{ "--card-width": `${props.width ?? DEFAULT_WIDTH}px` }}>
      <div class={styles.header}>
        <div class={styles.title}>{props.title}</div>
        <Show when={props.onClose}>
          <IconBtn kind="close" title="Close" onClick={() => props.onClose?.()} />
        </Show>
      </div>
      <div class={styles.body}>{props.children}</div>
      <Show when={props.footer}>
        <div class={styles.footer}>{props.footer}</div>
      </Show>
    </div>
  );
}
