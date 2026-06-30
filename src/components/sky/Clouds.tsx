import { createEffect, createSignal, For, type JSX } from "solid-js";
import { mulberry32 } from "../../lib/rng";
import { clamp01 } from "../../lib/skymath";
import { cloudClick } from "../../audio/sfx";
import styles from "./Clouds.module.scss";
import cloud0 from "../../assets/clouds/cloud_0/default.png";
import cloud1 from "../../assets/clouds/cloud_1/default.png";
import cloud2 from "../../assets/clouds/cloud_2/default.png";
import cloud3 from "../../assets/clouds/cloud_3/default.png";
import cloud4 from "../../assets/clouds/cloud_4/default.png";
import cloud5 from "../../assets/clouds/cloud_5/default.png";
import cloud6 from "../../assets/clouds/cloud_6/default.png";
import cloud7 from "../../assets/clouds/cloud_7/default.png";

const TARGET_ALIVE = 5;

const CLOUD_SRCS = [cloud0, cloud1, cloud2, cloud3, cloud4, cloud5, cloud6, cloud7];

// Half the source PNG widths; each cloud renders at base ±15%.
const CLOUD_BASE_WIDTHS = [185, 160, 61, 143, 186, 257, 228, 154];

interface Cloud {
  id: number;
  born: number;
  life: number;
  variant: number;
  startAngle: number;
  isBefore: boolean;
  rotationSpeed: number;
  width: number;
}

function spawnCloud(rng: () => number, animSec: number, id: number): Cloud {
  const variant = Math.floor(rng() * CLOUD_SRCS.length);
  return {
    id,
    born: animSec,
    life: 20 + rng() * 70,
    variant,
    startAngle: Math.round((rng() * 360) / 10) * 10,
    isBefore: rng() < 0.5,
    rotationSpeed: 90 + rng() * 110,
    width: Math.round(CLOUD_BASE_WIDTHS[variant] * (0.85 + rng() * 0.3)),
  };
}

function cloudOpacity(cloud: Cloud, animSec: number): number {
  const age = animSec - cloud.born;
  const fadeIn = clamp01(age / 2);
  const fadeOut = clamp01((cloud.life + 2 - age) / 2);
  return Math.min(fadeIn, fadeOut);
}

function CloudSprite(props: { cloud: Cloud; animSec: () => number }): JSX.Element {
  const cloud = props.cloud; // static per sprite — safe to capture
  return (
    <div
      class={`${styles.orbit} ${styles[`orbit--start-${cloud.startAngle}`]}`}
      style={{ "animation-duration": `${cloud.rotationSpeed}s` }}
    >
      <div
        class={styles.cloud}
        style={{
          opacity: String(cloudOpacity(cloud, props.animSec())),
          "animation-duration": `${cloud.rotationSpeed / 2}s`,
        }}
      >
        <img
          class={styles.cloudImage}
          src={CLOUD_SRCS[cloud.variant]}
          width={cloud.width}
          alt="cloud"
          draggable={false}
          decoding="async"
          onMouseDown={() => cloudClick()}
        />
      </div>
    </div>
  );
}

export function Clouds(props: {
  animSec: () => number;
  gameSec: () => number;
  cx: () => number;
  cy: () => number;
  planetSize: () => number;
  zBehind: number;
  zFront: number;
}): JSX.Element {
  const rng = mulberry32(Date.now() % 100000);
  let nextId = 0;
  let nextSpawn = 0;

  // Pre-populate ~5 clouds already faded in and scattered along their orbits so
  // the sky isn't empty on first paint, even while paused.
  const initial: Cloud[] = [];
  {
    const a = props.animSec();
    for (let i = 0; i < TARGET_ALIVE; i++) {
      const cloud = spawnCloud(rng, a, nextId++);
      cloud.born = a - 2 - rng() * 30;
      cloud.life = a - cloud.born + 20 + rng() * 70; // guarantee remaining lifetime
      initial.push(cloud);
    }
  }
  const [clouds, setClouds] = createSignal<Cloud[]>(initial);

  // Lifecycle: cull dead clouds, respawn after a 5–15 s delay. animSec is frozen
  // on pause, so this effect simply stops re-running.
  createEffect(() => {
    const a = props.animSec();
    const prev = clouds();
    const alive = prev.filter((cloud) => a - cloud.born <= cloud.life + 2);
    let changed = alive.length !== prev.length;
    if (alive.length < TARGET_ALIVE && a >= nextSpawn) {
      alive.push(spawnCloud(rng, a, nextId++));
      nextSpawn = a + 5 + rng() * 10;
      changed = true;
    }
    if (changed) setClouds(alive);
  });

  const behind = () => clouds().filter((cloud) => cloud.isBefore);
  const front = () => clouds().filter((cloud) => !cloud.isBefore);

  const group = (list: () => Cloud[], z: number): JSX.Element => (
    <div class={styles.layer} style={{ "z-index": String(z) }}>
      <For each={list()}>{(cloud) => <CloudSprite cloud={cloud} animSec={props.animSec} />}</For>
    </div>
  );

  return (
    <>
      {group(behind, props.zBehind)}
      {group(front, props.zFront)}
    </>
  );
}
