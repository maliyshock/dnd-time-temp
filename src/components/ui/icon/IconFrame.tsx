import type { JSX } from "solid-js";
import { FP } from "../../../styles/tokens";
import styles from "./IconFrame.module.scss";

export type IconSize = "s12" | "s14" | "s16" | "s18" | "s20" | "s24";

export type IconProps = { size?: IconSize; color?: string };

export type IconComponent = (props: IconProps) => JSX.Element;

const DEFAULT_SIZE: IconSize = "s16";

export function IconFrame(props: {
  viewBox: string;
  size?: IconSize;
  color?: string;
  children: JSX.Element;
}): JSX.Element {
  return (
    <svg viewBox={props.viewBox} class={styles[props.size ?? DEFAULT_SIZE]} style={{ color: props.color ?? FP.sub }}>
      {props.children}
    </svg>
  );
}
