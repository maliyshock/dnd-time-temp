import { createMemo, For, untrack, type JSX } from "solid-js";
import { createStar, getStarsAmount, starGlow, type Star } from "../../lib/stars";
import { mulberry32 } from "../../lib/rng";
import styles from "./StarField.module.scss";

function StarSprite(props: { star: Star }): JSX.Element {
  const star = props.star;
  const wrapperStyle: JSX.CSSProperties = {
    "--x": `${star.positionX}%`,
    "--y": `${star.positionY}%`,
    "--rot": `${star.rotation}deg`,
    "--size": `${star.size}px`,
    "--color": star.color,
    "--opacity": String(star.opacity),
    "--pulse-dur": `${star.pulseDuration}s`,
    "--pulse-delay": `${star.pulseDelay}s`,
  };

  if (star.isSpike) {
    return (
      <div class={`${styles.wrapper} ${styles.spikeWrapper}`} style={{ ...wrapperStyle, "--glow": starGlow(star.color) }}>
        <div class={styles.inner}>
          <div class={styles.star} />
          <svg class={styles.spikeStar} viewBox="0 0 24 24">
            <use href="#star-spikes" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div class={styles.wrapper} style={wrapperStyle}>
      <div class={styles.star} />
    </div>
  );
}

export function StarField(props: {
  w: () => number;
  h: () => number;
  alpha: () => number;
  running: () => boolean;
  day: () => number;
}): JSX.Element {
  // Seed base is fixed at mount (Math.random is pinned under freeze); the seed
  // itself changes per day, so each day gets a fresh yet deterministic field.
  const seedBase = Math.floor(Math.random() * 0x7fffffff);
  const hasSize = createMemo(() => props.w() > 0 && props.h() > 0);
  // The field regenerates once per in-game day (boundary at 06:00, when stars
  // are hidden). Resize does not regenerate — sizes are read untracked, as in TT.
  const stars = createMemo<Star[]>(() => {
    const random = mulberry32(seedBase ^ props.day());
    if (!hasSize()) return [];
    return untrack(() => {
      const amount = getStarsAmount(props.w(), props.h());
      return Array.from({ length: amount }, (_, index) => createStar(index, random));
    });
  });

  const fieldSize = createMemo(() => Math.hypot(props.w(), props.h()));

  return (
    <div
      data-testid="star-field"
      class={styles.root}
      data-paused={!props.running() ? "true" : undefined}
      style={{ "--alpha": String(props.alpha()), "--field-size": `${fieldSize()}px` }}
    >
      <div class={styles.field}>
        <For each={stars()}>{(star) => <StarSprite star={star} />}</For>
      </div>
    </div>
  );
}
