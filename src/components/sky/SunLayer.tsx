import { createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import { skyAt, sunStateAt } from "../../lib/skymath";
import { scream, sunFire } from "../../audio/sfx";
import { SunCrownIcon, SunSpikeIcon } from "../ui/icons";
import { Aura } from "./Aura";
import styles from "./SunLayer.module.scss";

const FACE_CLICKS = 30;
const FACE_DURATION_MS = 5000;
const COUNTER_RESET_MS = 2000;

export function SunLayer(props: {
  cx: () => number;
  cy: () => number;
  w: () => number;
  h: () => number;
  gameSec: () => number;
  visible: () => boolean;
}): JSX.Element {
  const hourOfDay = () => (props.gameSec() % 86400) / 3600;
  const state = createMemo(() => sunStateAt(hourOfDay()));
  const auraColor = createMemo(() => skyAt(hourOfDay()).bot);

  const [showFace, setShowFace] = createSignal(false);
  let clickCount = 0;
  let faceTimer: ReturnType<typeof setTimeout> | undefined;
  let resetTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => {
    clearTimeout(faceTimer);
    clearTimeout(resetTimer);
  });

  const handleClick = () => {
    sunFire();
    clickCount += 1;
    clearTimeout(resetTimer);
    if (clickCount > FACE_CLICKS) {
      clickCount = 0;
      setShowFace(true);
      scream();
      clearTimeout(faceTimer);
      faceTimer = setTimeout(() => setShowFace(false), FACE_DURATION_MS);
      return;
    }
    resetTimer = setTimeout(() => {
      clickCount = 0;
    }, COUNTER_RESET_MS);
  };

  return (
    <Show when={props.visible() && state().opacity > 0}>
      <div
        class={styles.orbit}
        style={{
          "--sun-angle": `${state().alpha}deg`,
          opacity: String(state().opacity),
          // Disable the sweep near the angle wrap (225°≡-135° at dawn) so the
          // sun never spins a full circle across the sky.
          transition: state().alpha <= -115 || state().alpha >= 205 ? "unset" : "transform 1s",
        }}
      >
        <div data-testid="sun-layer" class={styles.body} onMouseDown={handleClick}>
          <div class={styles.crown}>
            <div class={styles.crownContainer}>
              <SunSpikeIcon class={styles.crownSpikes} />
              <SunCrownIcon class={styles.starCrown} />
            </div>
            <div class={styles.crownContainer}>
              <SunSpikeIcon class={styles.crownSpikes} />
              <SunCrownIcon class={styles.starCrown} />
            </div>
          </div>
          <div classList={{ [styles.yolk]: true, [styles.face]: showFace() }} />
          <Aura color={auraColor} scaleUp={10} />
        </div>
      </div>
    </Show>
  );
}
