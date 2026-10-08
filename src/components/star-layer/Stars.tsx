import { createEffect, createMemo, createSignal, For, on, untrack, JSX, Show } from "solid-js";
import { createStar, getStarsAmount, starGlow, type Star } from "../../utils/stars";
import { starAlphaAt } from "../../utils/skymath";
import { unitInPeriod } from "../../utils/unitInPeriod";
import { DAY_START } from "../../constants/sky";
import { DAY, HOUR } from "../../constants/time";
import { clocksStore } from "../../state/clocksStore";
import styles from "./StarField.module.scss";
import { getHypotenuse } from "../../utils/getHypotenuse";
import { store } from "../../state/appStore";

function Star(props: { staticStar: Star }): JSX.Element {
  const { positionX, positionY, rotation, size, color, opacity, pulseDuration, pulseDelay, isSpike } = props.staticStar;
  const wrapperStyle: JSX.CSSProperties = {
    "--x": `${positionX}%`,
    "--y": `${positionY}%`,
    "--rot": `${rotation}deg`,
    "--size": `${size}px`,
    "--color": color,
    "--opacity": String(opacity),
    "--pulse-dur": `${pulseDuration}s`,
    "--pulse-delay": `${pulseDelay}s`,
  };

  const { wrapper, spikeWrapper, inner, star, spikeStar } = styles;

  return (
    <>
      {isSpike ? (
        <div class={`${wrapper} ${spikeWrapper}`} style={{ ...wrapperStyle, "--glow": starGlow(color) }}>
          <div class={inner}>
            <div class={star} />
            <svg class={spikeStar} viewBox="0 0 24 24">
              <use href="#star-spikes" />
            </svg>
          </div>
        </div>
      ) : (
        <div class={wrapper} style={wrapperStyle}>
          <div class={star} />
        </div>
      )}
    </>
  );
}

const viewportDiagonal = getHypotenuse({ width: window.innerWidth, height: window.innerHeight });

export function Stars(): JSX.Element {
  const alpha = createMemo(() => starAlphaAt(clocksStore.hourOfDay()));
  const isNewDay = createMemo(() => unitInPeriod({ seconds: Math.max(clocksStore.nowSec() - DAY_START * HOUR, 0), unit: DAY, per: 0 }));
  const [hidden, setHidden] = createSignal(untrack(alpha) <= 0);
  const [renderNewStars, setRenderNewStars] = createSignal(untrack(isNewDay));

  createEffect(() => {
    if (alpha() > 0) {
      setHidden(false);
    }
  });

  createEffect(() => {
    if (hidden()) {
      setRenderNewStars(isNewDay());
    }
  });

  const onOpacityEnd = (event: TransitionEvent) => {
    if (event.propertyName === "opacity" && untrack(alpha) <= 0) {
      setHidden(true);
    }
  };

  const stars = createMemo<Star[]>(
    on(renderNewStars, () => {
      const amount = getStarsAmount({ width: viewportDiagonal, height: viewportDiagonal });

      return Array.from({ length: amount }, (_, index) => createStar(index));
    }),
  );

  return (
    <div class={styles.starLayer}>
      <Show when={store.settings.showStars}>
        <div data-testid="star-field" class={styles.root} onTransitionEnd={onOpacityEnd} style={{ "--alpha": String(alpha()) }}>
          <div class={styles.field}>
            <For each={stars()}>{star => <Star staticStar={star} />}</For>
          </div>
        </div>
      </Show>
    </div>
  );
}
