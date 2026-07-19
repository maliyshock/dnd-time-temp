import { createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import { calculateSunAngle } from "../../utils/skymath";
import { useSky } from "./skyContext";
import { SunCrownIcon, SunSpikeIcon } from "./SunGlyphs";
import { Aura } from "./Aura";
import styles from "./SunLayer.module.scss";

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

const SWEEP_CLIP_LOW_DEG = 20;
const SWEEP_CLIP_HIGH_DEG = 330;

function useLandscape(): () => boolean {
  const query = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia !== "undefined" &&
    window.matchMedia("(orientation: landscape)").matches;
  const [landscape, setLandscape] = createSignal(query());

  if (typeof window !== "undefined" && typeof window.matchMedia !== "undefined") {
    const mediaQuery = window.matchMedia("(orientation: landscape)");
    const update = () => setLandscape(mediaQuery.matches);

    mediaQuery.addEventListener("change", update);
    onCleanup(() => mediaQuery.removeEventListener("change", update));
  }

  
return landscape;
}

type SunLayerProps = {
  gameSec: () => number;
  visible: () => boolean;
};

export function SunLayer(props: SunLayerProps): JSX.Element {
  const angle = createMemo(() => calculateSunAngle(props.gameSec()));
  const sky = useSky();
  const auraColor = () => sky().bot;

  const landscape = useLandscape();
  const cosine = createMemo(() => Math.cos(toRadians(angle())));
  const sine = createMemo(() => Math.sin(toRadians(angle())));
  // On desktop the vertical elevator follows the orientation-major axis.
  const amplitude = createMemo(() => (landscape() ? cosine() : sine()));

  return (
    <Show when={props.visible()}>
      <div
        class={styles.orbit}
        style={{
          "--sun-angle": `${angle()}deg`,
          // Disable the sweep near the angle wrap (dawn/midnight) so the sun
          // never spins a full circle across the sky.
          transition: angle() <= SWEEP_CLIP_LOW_DEG || angle() >= SWEEP_CLIP_HIGH_DEG ? "unset" : "transform 1s",
        }}
      >
        <div class={styles.container} style={{ transform: `translateX(${sine() * 100}%)` }}>
          <div
            class={styles.elevator}
            style={{ "--radiants": cosine(), "--amplitude": amplitude() }}
          >
            <div data-testid="sun-layer" class={styles.body}>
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
              <div class={styles.yolk} />
            </div>
            <Aura color={auraColor} scaleUp={10} />
          </div>
        </div>
      </div>
    </Show>
  );
}
