// Planet.tsx — rotating pixel-art planet (spec §4.4.1), ported from
// PlanetSphere in design/project/planet-viz.jsx:78-189. A 16×16 disc mask
// sampled from a 64×16 wrap-around texture; one full revolution per in-game
// day (the texture shifts one pixel column every 22.5 game-minutes).

import { createMemo, createSignal, Index, Show, type JSX } from "solid-js";
import { mulberry32 } from "../../lib/rng";
import { PLANET_COLORS } from "../../styles/tokens";

const MAP_W = 64;
const MAP_H = 16;

function makePlanetMap(seed: number): number[][] {
  const rng = mulberry32(seed);
  const blobs: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < 14; i++) {
    blobs.push({ x: rng() * MAP_W, y: rng() * MAP_H, r: 1.4 + rng() * 2.8 });
  }
  const map: number[][] = [];
  for (let x = 0; x < MAP_W; x++) {
    const col: number[] = [];
    for (let y = 0; y < MAP_H; y++) {
      const land = blobs.some((b) => {
        // wrap-aware distance on the x axis
        const dx = Math.min(Math.abs(x - b.x), MAP_W - Math.abs(x - b.x));
        const dy = y - b.y;
        return Math.sqrt(dx * dx + dy * dy) < b.r;
      });
      col.push(land ? 1 : 0);
    }
    map.push(col);
  }
  return map;
}

const PLANET_MAP = makePlanetMap(7);

const DITHER: number[][] = (() => {
  const rng = mulberry32(99);
  return Array.from({ length: MAP_W }, () =>
    Array.from({ length: MAP_H }, () => rng()),
  );
})();

interface Cell {
  x: number;
  y: number;
  color: string;
}

export function Planet(props: {
  size: () => number;
  gameSec: () => number;
  running: () => boolean;
  onToggle: () => void;
  auraColor: () => string;
}): JSX.Element {
  const [hover, setHover] = createSignal(false);
  const [pressed, setPressed] = createSignal(false);

  const px = () => props.size() / MAP_H;

  // One revolution per in-game day (86400 s).
  const offset = createMemo(
    () => Math.floor((props.gameSec() / 86400) * MAP_W) % MAP_W,
  );

  const cells = createMemo<Cell[]>(() => {
    const o = offset();
    const r = MAP_H / 2;
    const ccx = MAP_H / 2 - 0.5;
    const ccy = MAP_H / 2 - 0.5;
    const out: Cell[] = [];
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_H; x++) {
        const dx = x - ccx;
        const dy = y - ccy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > r - 0.1) continue;
        const mx = (x + o) % MAP_W;
        const land = PLANET_MAP[mx][y] === 1;
        const rim = d > r - 1.6;
        const sh = DITHER[mx][y];
        const color = land
          ? rim || sh < 0.3
            ? PLANET_COLORS.landDark
            : PLANET_COLORS.land
          : rim || sh < 0.22
            ? PLANET_COLORS.waterDark
            : PLANET_COLORS.water;
        out.push({ x, y, color });
      }
    }
    return out;
  });

  // ▶ always visible while paused; ⏹ only on hover while running.
  const showIcon = () => !props.running() || hover();

  return (
    <div
      onClick={() => props.onToggle()}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setPressed(false);
      }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      style={{
        position: "relative",
        width: `${props.size()}px`,
        height: `${props.size()}px`,
        cursor: "pointer",
        // Hover grows, press shrinks (spec §4.4.1: «увеличение/уменьшение»).
        transform: pressed() ? "scale(0.97)" : hover() ? "scale(1.05)" : "scale(1)",
        transition: "transform 0.18s ease",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: `${-props.size() * 0.22}px`,
          "border-radius": "50%",
          background: `radial-gradient(circle, ${props.auraColor()} 0%, transparent 68%)`,
          opacity: "0.65",
          "pointer-events": "none",
        }}
      />
      <Index each={cells()}>
        {(cell) => (
          <div
            style={{
              position: "absolute",
              left: `${cell().x * px()}px`,
              top: `${cell().y * px()}px`,
              width: `${px() + 0.5}px`,
              height: `${px() + 0.5}px`,
              background: cell().color,
            }}
          />
        )}
      </Index>
      <div
        style={{
          position: "absolute",
          inset: "0",
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
          opacity: showIcon() ? "1" : "0",
          transition: "opacity 0.18s ease",
          "pointer-events": "none",
        }}
      >
        <div
          style={{
            width: `${props.size() * 0.3}px`,
            height: `${props.size() * 0.3}px`,
            "border-radius": "50%",
            background: "rgba(255,255,255,0.92)",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
            "box-shadow": "0 3px 0 rgba(40,110,160,0.3)",
          }}
        >
          <Show
            when={props.running()}
            fallback={
              <div
                style={{
                  width: "0",
                  height: "0",
                  "margin-left": "8%",
                  "border-top": `${props.size() * 0.075}px solid transparent`,
                  "border-bottom": `${props.size() * 0.075}px solid transparent`,
                  "border-left": `${props.size() * 0.12}px solid #2B6A93`,
                }}
              />
            }
          >
            <div
              style={{
                width: "34%",
                height: "34%",
                "border-radius": "3px",
                background: "#2B6A93",
              }}
            />
          </Show>
        </div>
      </div>
    </div>
  );
}
