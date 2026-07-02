import { createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import { calculateSunAngle, skyAt } from "../../lib/skymath";
import { SunCrownIcon, SunSpikeIcon } from "../ui/icons";
import { Aura } from "./Aura";
import styles from "./SunLayer.module.scss";

const toRadians = (deg: number): number => (deg * Math.PI) / 180;

function useLandscape(): () => boolean {
  const query = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia !== "undefined" &&
    window.matchMedia("(orientation: landscape)").matches;
  const [landscape, setLandscape] = createSignal(query());
  if (typeof window !== "undefined" && typeof window.matchMedia !== "undefined") {
    const mql = window.matchMedia("(orientation: landscape)");
    const update = () => setLandscape(mql.matches);
    mql.addEventListener("change", update);
    onCleanup(() => mql.removeEventListener("change", update));
  }
  return landscape;
}

export function SunLayer(props: {
  gameSec: () => number;
  visible: () => boolean;
}): JSX.Element {
  const angle = createMemo(() => calculateSunAngle(props.gameSec()));
  const hourOfDay = () => (props.gameSec() % 86400) / 3600;
  const auraColor = createMemo(() => skyAt(hourOfDay()).bot);

  const landscape = useLandscape();
  const cos = createMemo(() => Math.cos(toRadians(angle())));
  const sin = createMemo(() => Math.sin(toRadians(angle())));
  // On desktop the vertical elevator follows the orientation-major axis.
  const amplitude = createMemo(() => (landscape() ? cos() : sin()));

  return (
    <Show when={props.visible()}>
      <div
        class={styles.orbit}
        style={{
          "--sun-angle": `${angle()}deg`,
          // Disable the sweep near the angle wrap (dawn/midnight) so the sun
          // never spins a full circle across the sky.
          transition: angle() <= 20 || angle() >= 330 ? "unset" : "transform 1s",
        }}
      >
        <div class={styles.container} style={{ transform: `translateX(${sin() * 100}%)` }}>
          <div
            class={styles.elevator}
            style={{ "--radiants": cos(), "--amplitude": amplitude() }}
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
