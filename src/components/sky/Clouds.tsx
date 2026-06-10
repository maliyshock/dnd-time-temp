// Clouds.tsx — orbiting cloud layer with lifecycle (spec §4.4.5), ported from
// spawnCloud/cloudState/CloudSprite in design/project/planet-viz.jsx:292-344
// plus the population loop from planet-demo-app.jsx:166-192. Renders both the
// behind-planet and in-front-of-planet groups so one shared population covers
// both depths. All motion derives from animSec, which the integrator freezes
// on pause — so clouds stop automatically. Clicking a cloud plays the soft
// "wet" click (spec §4.5.2).

import { createEffect, createMemo, createSignal, For, type JSX } from "solid-js";
import { mulberry32 } from "../../lib/rng";
import { clamp01, starAlphaAt } from "../../lib/skymath";
import { cloudClick } from "../../audio/sfx";

const TARGET_ALIVE = 5;

type CloudPart = readonly [number, number, number, number]; // [x, y, w, h]

// 4 canonical shapes from planet-viz.jsx + 3 more in the same stacked
// rounded-rect style (spec §4.4.5 asks for 7 variants). Parts live inside a
// 130×44 box.
const CLOUD_SHAPES: ReadonlyArray<readonly CloudPart[]> = [
  [[0, 16, 110, 26], [18, 0, 44, 34], [52, 6, 40, 30]],
  [[0, 14, 90, 24], [26, 0, 40, 30]],
  [[0, 18, 130, 24], [16, 4, 38, 30], [48, 0, 46, 34], [86, 8, 34, 26]],
  [[0, 12, 70, 22], [14, 0, 34, 26]],
  [[0, 16, 100, 26], [10, 4, 36, 30], [44, 0, 42, 34], [78, 8, 30, 24]],
  [[0, 15, 80, 24], [8, 2, 32, 28], [38, 6, 34, 26]],
  [[0, 18, 120, 24], [30, 2, 48, 34], [70, 8, 36, 28]],
];

interface Cloud {
  id: number;
  born: number;
  life: number;
  speed: number;
  startAngle: number;
  scale: number;
  shape: number;
  front: boolean;
  bobPhase: number;
}

function spawnCloud(rng: () => number, animSec: number, id: number): Cloud {
  return {
    id,
    born: animSec,
    life: 20 + rng() * 70,
    speed: (360 / (90 + rng() * 110)) * (rng() < 0.5 ? 1 : -1),
    startAngle: rng() * 360,
    scale: 0.5 + rng() * 0.7,
    shape: Math.floor(rng() * CLOUD_SHAPES.length),
    front: rng() < 0.5,
    bobPhase: rng() * Math.PI * 2,
  };
}

function cloudState(
  c: Cloud,
  animSec: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): { x: number; y: number; opacity: number } {
  const age = animSec - c.born;
  const fadeIn = clamp01(age / 2);
  const fadeOut = clamp01((c.life + 2 - age) / 2);
  const angle = ((c.startAngle + c.speed * age) * Math.PI) / 180;
  const bob = Math.sin(animSec * 0.7 + c.bobPhase) * 6;
  return {
    x: cx + rx * Math.cos(angle),
    y: cy + ry * Math.sin(angle) + bob,
    opacity: Math.min(fadeIn, fadeOut) * 0.92,
  };
}

function CloudSprite(props: {
  c: Cloud;
  animSec: () => number;
  cx: () => number;
  cy: () => number;
  rx: () => number;
  ry: () => number;
  night: () => boolean;
}): JSX.Element {
  const c = props.c; // static per sprite — safe to capture
  const st = createMemo(() =>
    cloudState(c, props.animSec(), props.cx(), props.cy(), props.rx(), props.ry()),
  );
  return (
    <div
      onClick={() => cloudClick()}
      style={{
        position: "absolute",
        left: `${st().x - 60 * c.scale}px`,
        top: `${st().y - 22 * c.scale}px`,
        width: `${130 * c.scale}px`,
        height: `${44 * c.scale}px`,
        opacity: String(st().opacity * (props.night() ? 0.25 : 1)),
        "pointer-events": "none",
      }}
    >
      <For each={CLOUD_SHAPES[c.shape]}>
        {(p) => (
          <div
            style={{
              position: "absolute",
              left: `${p[0] * c.scale}px`,
              top: `${p[1] * c.scale}px`,
              width: `${p[2] * c.scale}px`,
              height: `${p[3] * c.scale}px`,
              background: props.night() ? "#9FB3E8" : "#FFFFFF",
              "border-radius": `${22 * c.scale}px`,
              "pointer-events": "auto",
              cursor: "pointer",
            }}
          />
        )}
      </For>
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

  // Pre-populate ~5 clouds already faded in and scattered along the orbit so
  // the sky isn't empty on first paint, even while paused.
  const initial: Cloud[] = [];
  {
    const a = props.animSec();
    for (let i = 0; i < TARGET_ALIVE; i++) {
      const c = spawnCloud(rng, a, nextId++);
      c.born = a - 2 - rng() * 30;
      c.life = a - c.born + 20 + rng() * 70; // guarantee remaining lifetime
      initial.push(c);
    }
  }
  const [clouds, setClouds] = createSignal<Cloud[]>(initial);

  // Lifecycle: cull dead clouds, respawn after a 5–15 s delay. animSec is
  // frozen on pause, so this effect simply stops re-running.
  createEffect(() => {
    const a = props.animSec();
    const prev = clouds();
    const alive = prev.filter((c) => a - c.born <= c.life + 2);
    let changed = alive.length !== prev.length;
    if (alive.length < TARGET_ALIVE && a >= nextSpawn) {
      alive.push(spawnCloud(rng, a, nextId++));
      nextSpawn = a + 5 + rng() * 10;
      changed = true;
    }
    if (changed) setClouds(alive);
  });

  const night = createMemo(
    () => starAlphaAt((props.gameSec() % 86400) / 3600) > 0.5,
  );
  const rx = () => props.planetSize() * 1.05;
  const ry = () => props.planetSize() * 0.46;

  const behind = createMemo(() => clouds().filter((c) => !c.front));
  const front = createMemo(() => clouds().filter((c) => c.front));

  const group = (list: () => Cloud[], z: number): JSX.Element => (
    <div
      style={{
        position: "absolute",
        inset: "0",
        "z-index": String(z),
        "pointer-events": "none",
      }}
    >
      <For each={list()}>
        {(c) => (
          <CloudSprite
            c={c}
            animSec={props.animSec}
            cx={props.cx}
            cy={props.cy}
            rx={rx}
            ry={ry}
            night={night}
          />
        )}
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
