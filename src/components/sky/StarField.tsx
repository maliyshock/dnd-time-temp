// StarField.tsx — twinkling night sky (spec §4.4.4), ported from
// makeStars/StarSprite/StarField in design/project/planet-viz.jsx:213-288.
// Stars are clickable and play their per-type note (spec §4.5.3). The field
// is seeded randomly per mount so every visit gets a different sky, while a
// resize regenerates deterministically from the same seed.

import { createMemo, For, type JSX } from "solid-js";
import { mulberry32 } from "../../lib/rng";
import { starSound, type StarTypeKey } from "../../audio/sfx";

interface StarType {
  key: StarTypeKey;
  color: string;
  p: number;
}

const STAR_TYPES: StarType[] = [
  { key: "white", color: "#FFFFFF", p: 0.5 },
  { key: "blue", color: "#9FD9FF", p: 0.15 },
  { key: "green", color: "#A9F2C5", p: 0.1 },
  { key: "orange", color: "#FFBE8C", p: 0.1 },
  { key: "yellow", color: "#FFE9A0", p: 0.1 },
  { key: "broken", color: "#D9B8FF", p: 0.05 },
];

function pickStarType(r: number): StarType {
  let acc = 0;
  for (const t of STAR_TYPES) {
    acc += t.p;
    if (r < acc) return t;
  }
  return STAR_TYPES[0];
}

interface Star {
  id: number;
  type: StarType;
  x: number;
  y: number;
  size: number;
  dur: number;
  delay: number;
}

function makeStars(w: number, h: number, seed: number): Star[] {
  const diag = Math.sqrt(w * w + h * h);
  const count = Math.max(120, Math.min(250, Math.round(diag / (w < 480 ? 5 : 9))));
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const type = pickStarType(rng());
    return {
      id: i,
      type,
      x: rng() * w,
      y: rng() * h,
      size: 4 + Math.pow(rng(), 2.2) * 20,
      dur: 2.5 + rng() * 1.5,
      delay: rng() * 4,
    };
  });
}

function StarSprite(props: { s: Star; clickable: () => boolean }): JSX.Element {
  const s = props.s; // static per sprite — safe to capture
  const anim = s.type.key === "broken" ? "star-glitch" : "star-twinkle";
  const common = (): JSX.CSSProperties => ({
    position: "absolute",
    left: `${s.x}px`,
    top: `${s.y}px`,
    animation: `${anim} ${s.dur}s ease-in-out ${s.delay}s infinite alternate`,
    "pointer-events": props.clickable() ? "auto" : "none",
    cursor: "pointer",
  });
  const click = () => starSound(s.type.key);

  if (s.size > 13) {
    // spiked star: two crossing bars + bright core
    const L = s.size;
    const T = Math.max(2, s.size / 7);
    return (
      <div class="star" onClick={click} style={{ ...common(), width: `${L}px`, height: `${L}px` }}>
        <div
          style={{
            position: "absolute",
            left: "0",
            top: `${(L - T) / 2}px`,
            width: `${L}px`,
            height: `${T}px`,
            "border-radius": `${T}px`,
            background: s.type.color,
            opacity: "0.9",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${(L - T) / 2}px`,
            top: "0",
            width: `${T}px`,
            height: `${L}px`,
            "border-radius": `${T}px`,
            background: s.type.color,
            opacity: "0.9",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${L / 2 - L / 6}px`,
            top: `${L / 2 - L / 6}px`,
            width: `${L / 3}px`,
            height: `${L / 3}px`,
            "border-radius": "50%",
            background: s.type.color,
            "box-shadow": `0 0 ${L / 2}px ${L / 6}px ${s.type.color}55`,
          }}
        />
      </div>
    );
  }

  if (s.type.key === "broken") {
    // broken star: two offset squares, glitch blink
    return (
      <div class="star" onClick={click} style={{ ...common(), width: `${s.size}px`, height: `${s.size}px` }}>
        <div
          style={{
            position: "absolute",
            left: "0",
            top: "0",
            width: `${s.size * 0.55}px`,
            height: `${s.size * 0.55}px`,
            background: s.type.color,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: "0",
            bottom: "0",
            width: `${s.size * 0.45}px`,
            height: `${s.size * 0.45}px`,
            background: s.type.color,
            opacity: "0.7",
          }}
        />
      </div>
    );
  }

  return (
    <div
      class="star"
      onClick={click}
      style={{
        ...common(),
        width: `${s.size * 0.55}px`,
        height: `${s.size * 0.55}px`,
        "border-radius": "50%",
        background: s.type.color,
      }}
    />
  );
}

export function StarField(props: {
  w: () => number;
  h: () => number;
  alpha: () => number;
  running: () => boolean;
}): JSX.Element {
  const seed = Math.floor(Math.random() * 0x7fffffff);
  const stars = createMemo(() =>
    props.w() > 0 && props.h() > 0 ? makeStars(props.w(), props.h(), seed) : [],
  );
  // Invisible stars (daytime) must not catch clicks.
  const clickable = () => props.alpha() > 0;

  return (
    <div
      data-paused={!props.running() ? "true" : undefined}
      style={{
        position: "absolute",
        inset: "0",
        opacity: String(props.alpha()),
        transition: "opacity 0.5s linear",
        "pointer-events": "none",
        "z-index": "0",
      }}
    >
      <For each={stars()}>{(s) => <StarSprite s={s} clickable={clickable} />}</For>
    </div>
  );
}
