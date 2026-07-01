import { createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import { calculateSunAngle, skyAt } from "../../lib/skymath";
import { scream, sunFire } from "../../audio/sfx";
import { SunCrownIcon, SunSpikeIcon } from "../ui/icons";
import { Aura } from "./Aura";
import styles from "./SunLayer.module.scss";

const FACE_CLICKS = 30;
const FACE_DURATION_MS = 5000;
const COUNTER_RESET_MS = 2000;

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
            </div>
            <Aura color={auraColor} scaleUp={10} />
          </div>
        </div>
      </div>
    </Show>
  );
}
