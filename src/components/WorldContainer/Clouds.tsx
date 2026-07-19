import { createEffect, createSignal, For, onCleanup, type JSX } from "solid-js";
import { mulberry32 } from "../../utils/rng";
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

// TODO: should not be hardcoded, use js create image out img src
// see /Users/denismalyshokpetsdeli.de/other/dnd-time/src/store/slices/clouds/utils/buildCloud.ts
// Half the source PNG widths; each cloud renders at base ±15%.
const CLOUD_BASE_WIDTHS = [185, 160, 61, 143, 186, 257, 228, 154];

type Cloud = {
  id: number;
  variant: number;
  startAngle: number;
  isBefore: boolean;
  rotationSpeed: number;
  width: number;
  lifeMs: number;
  initial: boolean;
};

type BuildCloudArgs = {
  random: () => number;
  id: number;
  initial: boolean;
};

type SetFadeFlagArgs = {
  id: number;
  on: boolean;
};

function buildCloud({ random, id, initial }: BuildCloudArgs): Cloud {
  const variant = Math.floor(random() * CLOUD_SRCS.length);

  return {
    id,
    variant,
    startAngle: Math.round((random() * 360) / 10) * 10,
    isBefore: random() < 0.5,
    rotationSpeed: 90 + random() * 110,
    width: Math.round(CLOUD_BASE_WIDTHS[variant] * (0.85 + random() * 0.3)),
    lifeMs: (20 + random() * 70) * 1000,
    initial,
  };
}

// TODO: should be component
type CloudSpriteProps = {
  cloud: Cloud;
  fading: () => boolean;
};

function CloudSprite(props: CloudSpriteProps): JSX.Element {
  const { cloud } = props;
  const [shown, setShown] = createSignal(cloud.initial);

  if (!cloud.initial) {
    const timer = setTimeout(() => setShown(true), 20);

    onCleanup(() => clearTimeout(timer));
  }

  const opacity = () => (props.fading() || !shown() ? 0 : 1);

  return (
    <div class={`${styles.orbit} ${styles[`orbit--start-${cloud.startAngle}`]}`} style={{ "animation-duration": `${cloud.rotationSpeed}s` }}>
      <div class={styles.cloud} style={{ "opacity": String(opacity()), "animation-duration": `${cloud.rotationSpeed / 2}s` }}>
        <img class={styles.cloudImage} src={CLOUD_SRCS[cloud.variant]} width={cloud.width} alt="cloud" draggable={false} decoding="async" />
      </div>
    </div>
  );
}

type CloudsProps = {
  running: () => boolean;
  zBehind: number;
  zFront: number;
};

export function Clouds(props: CloudsProps): JSX.Element {
  const random = mulberry32(Date.now() % 100000);
  let nextId = 0;
  const [clouds, setClouds] = createSignal<Cloud[]>([]);
  const [fading, setFading] = createSignal<Set<number>>(new Set());

  // Pause-safe timers (reference useTimer): each pending timeout tracks its
  // remaining real time; one effect arms them while the world runs and freezes
  // them on pause, so cloud lifecycles need no per-frame clock and never advance
  // while paused.
  type PausableTimer = {
    callback: () => void;
    remaining: number;
    startedAt: number;
    handle: ReturnType<typeof setTimeout> | null;
  };
  const timers = new Set<PausableTimer>();
  const arm = (timer: PausableTimer): void => {
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => {
      timer.handle = null;
      timers.delete(timer);
      timer.callback();
    }, timer.remaining);
  };

  const schedule = (delayMs: number, callback: () => void): void => {
    const timer: PausableTimer = { callback, remaining: Math.max(0, delayMs), startedAt: 0, handle: null };

    timers.add(timer);
    if (props.running()) arm(timer);
  };

  createEffect(() => {
    const running = props.running();

    for (const timer of timers) {
      if (running && timer.handle == null) {
        arm(timer);
      } else if (!running && timer.handle != null) {
        clearTimeout(timer.handle);
        timer.handle = null;
        timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
      }
    }
  });
  onCleanup(() => {
    for (const timer of timers) if (timer.handle != null) clearTimeout(timer.handle);
  });

  const setFadeFlag = ({ id, on }: SetFadeFlagArgs): void => {
    setFading(current => {
      const next = new Set(current);

      if (on) next.add(id);
      else next.delete(id);

      return next;
    });
  };

  const spawn = (initial: boolean): void => {
    const cloud = buildCloud({ random, id: nextId++, initial });

    setClouds(current => [...current, cloud]);
    schedule(cloud.lifeMs - FADE_MS, () => setFadeFlag({ id: cloud.id, on: true }));
    schedule(cloud.lifeMs, () => {
      setClouds(current => current.filter(candidate => candidate.id !== cloud.id));
      setFadeFlag({ id: cloud.id, on: false });
      scheduleRespawn();
    });
  };

  // TODO: magic numbers
  const scheduleRespawn = (): void => {
    schedule(5000 + random() * 10000, () => {
      if (clouds().length < TARGET_ALIVE) spawn(false);
    });
  };

  for (let index = 0; index < TARGET_ALIVE; index++) spawn(true);

  const behind = () => clouds().filter(cloud => cloud.isBefore);
  const front = () => clouds().filter(cloud => !cloud.isBefore);

  const group = (list: () => Cloud[], zIndex: number): JSX.Element => (
    <div class={styles.layer} style={{ "z-index": String(zIndex) }}>
      <For each={list()}>{cloud => <CloudSprite cloud={cloud} fading={() => fading().has(cloud.id)} />}</For>
    </div>
  );

  return (
    <>
      {group(behind, props.zBehind)}
      {group(front, props.zFront)}
    </>
  );
}
