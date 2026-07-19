import { createEffect, createMemo, createSignal, For, untrack, type JSX } from "solid-js";
import { createStar, getStarsAmount, starGlow, type Star } from "../../utils/stars";
import { mulberry32 } from "../../utils/rng";
import styles from "./StarField.module.scss";

type StarSpriteProps = {
  star: Star;
};

function StarSprite(props: StarSpriteProps): JSX.Element {
  const {star} = props;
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

type StarFieldProps = {
  width: () => number;
  height: () => number;
  alpha: () => number;
  running: () => boolean;
  day: () => number;
};

export function StarField(props: StarFieldProps): JSX.Element {
  // Seed base is fixed at mount (Math.random is pinned under freeze); the seed
  // itself changes per day, so each day gets a fresh yet deterministic field.
  const seedBase = Math.floor(Math.random() * 0x7fffffff);
  const hasSize = createMemo(() => props.width() > 0 && props.height() > 0);

  // The field is only ever rebuilt while it is fully faded out, so a time jump
  // (e.g. 05:00 -> 12:00) can't swap the visible star pattern mid-fade. JS alpha
  // snaps to 0 instantly, but the CSS opacity keeps transitioning, so `hidden`
  // is driven by the actual opacity transitionend rather than the alpha value.
  const [hidden, setHidden] = createSignal(untrack(props.alpha) <= 0);
  const [renderDay, setRenderDay] = createSignal(untrack(props.day));

  createEffect(() => {
    if (props.alpha() > 0) setHidden(false);
  });
  createEffect(() => {
    const day = props.day();

    if (hidden()) setRenderDay(day);
  });
  const onOpacityEnd = (event: TransitionEvent) => {
    if (event.propertyName === "opacity" && untrack(props.alpha) <= 0) setHidden(true);
  };

  // The field regenerates once per in-game day (boundary at 06:00, when stars
  // are hidden). Resize does not regenerate — sizes are read untracked, as in TT.
  const stars = createMemo<Star[]>(() => {
    const random = mulberry32(seedBase ^ renderDay());

    if (!hasSize()) return [];
    
return untrack(() => {
      const amount = getStarsAmount(props.width(), props.height());

      
return Array.from({ length: amount }, (_, index) => createStar(index, random));
    });
  });

  const fieldSize = createMemo(() => Math.hypot(props.width(), props.height()));

  return (
    <div
      data-testid="star-field"
      class={styles.root}
      onTransitionEnd={onOpacityEnd}
      data-paused={!props.running() ? "true" : undefined}
      style={{ "--alpha": String(props.alpha()), "--field-size": `${fieldSize()}px` }}
    >
      <div class={styles.field}>
        <For each={stars()}>{(star) => <StarSprite star={star} />}</For>
      </div>
    </div>
  );
}
