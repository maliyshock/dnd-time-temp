import { Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { IconBtn } from "./IconBtn";
import { CloseIcon } from "./icon/glyphs/close";
import styles from "./Card.module.scss";

type CardProps = {
  width?: number;
  title: string;
  onClose?: () => void;
  footer?: JSX.Element;
  children: JSX.Element;
};

export function Card(props: CardProps) {
  return (
    <div class={styles.card}>
      <div class={styles.header}>
        <div class={styles.title}>{props.title}</div>
        <Show when={props.onClose}>
          <IconBtn title="Close" onClick={() => props.onClose?.()}>
            <CloseIcon color={FP.primaryDeep} size="small" />
          </IconBtn>
        </Show>
      </div>
      <div class={styles.body}>{props.children}</div>
      <Show when={props.footer}>
        <div class={styles.footer}>{props.footer}</div>
      </Show>
    </div>
  );
}
