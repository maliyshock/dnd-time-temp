import { Show, type JSX } from "solid-js";
import { PlayIcon, StopIcon } from "../ui/icons";
import groundDesktop from "../../assets/small_world/ground.webp";
import groundMobile from "../../assets/small_world/ground_mob.webp";
import atmoDesktop from "../../assets/small_world/atmo.webp";
import atmoMobile from "../../assets/small_world/atmo_mob.webp";
import styles from "./Planet.module.scss";

export function Planet(props: {
  size: () => number;
  gameSec: () => number;
  running: () => boolean;
  onToggle: () => void;
  auraColor: () => string;
}): JSX.Element {
  return (
    <div
      class={styles.world}
      data-testid="planet"
      style={{
        width: `${props.size()}px`,
        height: `${props.size()}px`,
        "--anim-state": props.running() ? "running" : "paused",
      }}
    >
      <div class={`${styles.block} ${styles.spin}`}>
        <picture class={styles.atmosphere}>
          <source media="(min-width: 420px)" srcset={atmoDesktop} type="image/webp" />
          <img draggable={false} src={atmoMobile} alt="atmosphere" decoding="async" />
        </picture>
      </div>

      <button
        class={`${styles.block} ${styles.button}`}
        onMouseDown={() => props.onToggle()}
      >
        <picture class={`${styles.ground} ${styles.spin}`}>
          <source media="(min-width: 420px)" srcset={groundDesktop} type="image/webp" />
          <img draggable={false} src={groundMobile} alt="Small World" decoding="async" />
        </picture>

        <span class={styles.buttonIcon}>
          <Show when={props.running()} fallback={<PlayIcon />}>
            <StopIcon />
          </Show>
        </span>
      </button>
    </div>
  );
}
