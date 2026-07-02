import { createEffect, createSignal, For, onCleanup, type JSX } from "solid-js";
import { mulberry32 } from "../../lib/rng";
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
const FADE_MS = 2000;

const CLOUD_SRCS = [cloud0, cloud1, cloud2, cloud3, cloud4, cloud5, cloud6, cloud7];

// Half the source PNG widths; each cloud renders at base ±15%.
const CLOUD_BASE_WIDTHS = [185, 160, 61, 143, 186, 257, 228, 154];

interface Cloud {
  id: number;
  variant: number;
  startAngle: number;
  isBefore: boolean;
  rotationSpeed: number;
  width: number;
  lifeMs: number;
  initial: boolean;
}

function buildCloud(rng: () => number, id: number, initial: boolean): Cloud {
  const variant = Math.floor(rng() * CLOUD_SRCS.length);
  return {
    id,
    variant,
    startAngle: Math.round((rng() * 360) / 10) * 10,
    isBefore: rng() < 0.5,
    rotationSpeed: 90 + rng() * 110,
    width: Math.round(CLOUD_BASE_WIDTHS[variant] * (0.85 + rng() * 0.3)),
    lifeMs: (20 + rng() * 70) * 1000,
    initial,
  };
}

// Pre-populated clouds start already faded in; respawns fade in via CSS. The
// timer that flips this must run a tick after insertion so the 0→1 opacity
// transition actually plays.
function CloudSprite(props: { cloud: Cloud; fading: () => boolean }): JSX.Element {
  const cloud = props.cloud;
  const [shown, setShown] = createSignal(cloud.initial);
  if (!cloud.initial) {
    const id = setTimeout(() => setShown(true), 20);
    onCleanup(() => clearTimeout(id));
  }
  const opacity = () => (props.fading() || !shown() ? 0 : 1);
  return (
    <div
      class={`${styles.orbit} ${styles[`orbit--start-${cloud.startAngle}`]}`}
      style={{ "animation-duration": `${cloud.rotationSpeed}s` }}
    >
      <div
        class={styles.cloud}
        style={{ opacity: String(opacity()), "animation-duration": `${cloud.rotationSpeed / 2}s` }}
      >
        <img
          class={styles.cloudImage}
          src={CLOUD_SRCS[cloud.variant]}
          width={cloud.width}
          alt="cloud"
          draggable={false}
          decoding="async"
        />
      </div>
    </div>
  );
}

export function Clouds(props: {
  running: () => boolean;
  zBehind: number;
  zFront: number;
}): JSX.Element {
  const rng = mulberry32(Date.now() % 100000);
  let nextId = 0;
  const [clouds, setClouds] = createSignal<Cloud[]>([]);
  const [fading, setFading] = createSignal<Set<number>>(new Set());

  // Pause-safe timers (reference useTimer): each pending timeout tracks its
  // remaining real time; one effect arms them while the world runs and freezes
  // them on pause, so cloud lifecycles need no per-frame clock and never advance
  // while paused.
  interface PTimer {
    cb: () => void;
    remaining: number;
    startedAt: number;
    handle: ReturnType<typeof setTimeout> | null;
  }
  const timers = new Set<PTimer>();
  const arm = (t: PTimer): void => {
    t.startedAt = Date.now();
    t.handle = setTimeout(() => {
      t.handle = null;
      timers.delete(t);
      t.cb();
    }, t.remaining);
  };
  const schedule = (delayMs: number, cb: () => void): void => {
    const t: PTimer = { cb, remaining: Math.max(0, delayMs), startedAt: 0, handle: null };
    timers.add(t);
    if (props.running()) arm(t);
  };
  createEffect(() => {
    const run = props.running();
    for (const t of timers) {
      if (run && t.handle == null) {
        arm(t);
      } else if (!run && t.handle != null) {
        clearTimeout(t.handle);
        t.handle = null;
        t.remaining = Math.max(0, t.remaining - (Date.now() - t.startedAt));
      }
    }
  });
  onCleanup(() => {
    for (const t of timers) if (t.handle != null) clearTimeout(t.handle);
  });

  const setFadeFlag = (id: number, on: boolean): void => {
    setFading((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const spawn = (initial: boolean): void => {
    const cloud = buildCloud(rng, nextId++, initial);
    setClouds((cs) => [...cs, cloud]);
    schedule(cloud.lifeMs - FADE_MS, () => setFadeFlag(cloud.id, true));
    schedule(cloud.lifeMs, () => {
      setClouds((cs) => cs.filter((c) => c.id !== cloud.id));
      setFadeFlag(cloud.id, false);
      scheduleRespawn();
    });
  };
  const scheduleRespawn = (): void => {
    schedule(5000 + rng() * 10000, () => {
      if (clouds().length < TARGET_ALIVE) spawn(false);
    });
  };

  for (let i = 0; i < TARGET_ALIVE; i++) spawn(true);

  const behind = () => clouds().filter((c) => c.isBefore);
  const front = () => clouds().filter((c) => !c.isBefore);

  const group = (list: () => Cloud[], z: number): JSX.Element => (
    <div class={styles.layer} style={{ "z-index": String(z) }}>
      <For each={list()}>
        {(cloud) => <CloudSprite cloud={cloud} fading={() => fading().has(cloud.id)} />}
      </For>
    </div>
  );

  return (
    <>
      {group(behind, props.zBehind)}
      {group(front, props.zFront)}
    </>
  );
}
