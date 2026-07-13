import { type JSX } from "solid-js";
import styles from "./Aura.module.scss";

export function Aura(props: {
  color: () => string;
  scaleUp?: number;
  transparencyStart?: number;
}): JSX.Element {
  return (
    <div
      class={styles.aura}
      style={{
        "--aura-color": props.color(),
        "--aura-scale": String(props.scaleUp ?? 1),
        "--aura-transparency": `${props.transparencyStart ?? 70}%`,
      }}
    />
  );
}
