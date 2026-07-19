import { createEffect, createMemo, createSignal, For, untrack, type JSX } from "solid-js";
import { createStar, getStarsAmount, starGlow, type Star } from "../../utils/stars";
import { mulberry32 } from "../../utils/rng";
import { starAlphaAt } from "../../utils/skymath";
import { unitInPeriod } from "../../utils/unitInPeriod";
import { DAY_START } from "../../constants/sky";
import { DAY, HOUR } from "../../constants/time";
import { clocksStore } from "../../state/clocksStore";
import styles from "./StarField.module.scss";

type StarSpriteProps = {
  star: Star;
};

function StarSprite(props: StarSpriteProps): JSX.Element {
  const { star } = props;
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
  width: number;
  height: number;
};

export function Stars(props: StarFieldProps): JSX.Element {
  // TODO: lots of magic numbers. what the heck is 0x7fffffff
  const seedBase = Math.floor(Math.random() * 0x7fffffff);
  const alpha = createMemo(() => starAlphaAt(clocksStore.hourOfDay()));
  const dayCounter = createMemo(() => unitInPeriod({ seconds: Math.max(clocksStore.nowSec() - DAY_START * HOUR, 0), unit: DAY, per: 0 }));
  const [hidden, setHidden] = createSignal(untrack(alpha) <= 0);
  const [renderDay, setRenderDay] = createSignal(untrack(dayCounter));

  createEffect(() => {
    if (alpha() > 0) setHidden(false);
  });

  createEffect(() => {
    if (hidden()) {
      setRenderDay(dayCounter());
    }
  });
  const onOpacityEnd = (event: TransitionEvent) => {
    if (event.propertyName === "opacity" && untrack(alpha) <= 0) setHidden(true);
  };

  const stars = createMemo<Star[]>(() => {
    // TODO: mulberry32 looks like an overcomplication
    const random = mulberry32(seedBase ^ renderDay());
    const amount = getStarsAmount(props.width, props.height);

    return Array.from({ length: amount }, (_, index) => createStar(index, random));
  });

  return (
    <div data-testid="star-field" class={styles.root} onTransitionEnd={onOpacityEnd} style={{ "--alpha": String(alpha()) }}>
      <div class={styles.field}>
        <For each={stars()}>{star => <StarSprite star={star} />}</For>
      </div>
    </div>
  );
}
