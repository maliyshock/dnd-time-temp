// skymath.ts — sky gradient, star and sun time math for the day cycle.
// Ported verbatim from design/project/planet-viz.jsx (lines 16-74), just typed.

import { SEC_PER_HOUR } from "./calendar";

// Start of daylight (06:00). starAlphaAt is 0 at this boundary, so stars are
// invisible here — which is why it doubles as the star-field regeneration point.
export const DAY_START = 6 * SEC_PER_HOUR;

export function hexLerp(a: string, b: string, t: number): string {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export interface SkyStop {
  name: string;
  h: number;
  top: string;
  bot: string;
  ang: number;
}

// Named keypoints across the day (hours 0–24). top/bot are the gradient ends,
// ang is the linear-gradient angle (defaults to 45 where unspecified).
export const SKY_GRADIENTS: SkyStop[] = [
  { name: "ZERO_TIME",          h: 0,    top: "#0f0c29", bot: "#302b63", ang: 45 },
  { name: "DAWN_START",         h: 5,    top: "#4b6cb7", bot: "#182848", ang: 45 },
  { name: "DAWN",               h: 5.5,  top: "#FF7E5F", bot: "#2B4C7E", ang: 45 },
  { name: "DAY_START",          h: 6,    top: "#2B82E4", bot: "#1E6BFF", ang: 65 },
  { name: "DAY_START + 1 hour", h: 7,    top: "#00BFFF", bot: "#1E90FF", ang: 70 },
  { name: "SUNSET_START",       h: 18,   top: "#003582", bot: "#245399", ang: 100 },
  { name: "SUNSET",             h: 18.5, top: "#a18cd1", bot: "#fbc2eb", ang: 100 },
  { name: "NIGHT_START",        h: 19,   top: "#182848", bot: "#4b6cb7", ang: 135 },
  { name: "END",                h: 24,   top: "#0f0c29", bot: "#302b63", ang: 135 },
];

export function skyAt(h: number): { top: string; bot: string; ang: number } {
  let i = 0;
  while (i < SKY_GRADIENTS.length - 2 && SKY_GRADIENTS[i + 1].h <= h) i++;
  const a = SKY_GRADIENTS[i], b = SKY_GRADIENTS[i + 1];
  const t = (h - a.h) / (b.h - a.h);
  return {
    top: hexLerp(a.top, b.top, t),
    bot: hexLerp(a.bot, b.bot, t),
    ang: a.ang + (b.ang - a.ang) * t,
  };
}

// LEGACY / under review: the previous dnd.time.demo palette. Kept alongside for
// comparison, not used in any calculation.
export interface SkyKey {
  h: number;
  top: string;
  bot: string;
  ang: number;
}

export const SKY_KEYS: SkyKey[] = [
  { h: 0,    top: "#16224E", bot: "#3A4E8C", ang: 200 },
  { h: 5,    top: "#2A3C77", bot: "#5A6FB0", ang: 195 },
  { h: 5.5,  top: "#7B6BB5", bot: "#FFAF87", ang: 172 },
  { h: 6,    top: "#4FA8E8", bot: "#8ED1F7", ang: 180 },
  { h: 7,    top: "#6EC3F2", bot: "#CDEDFB", ang: 180 },
  { h: 18,   top: "#4E8FD0", bot: "#9FC6EA", ang: 186 },
  { h: 18.5, top: "#9A6BB8", bot: "#FF9D8A", ang: 196 },
  { h: 19,   top: "#3A3F7E", bot: "#7A5E9E", ang: 200 },
  { h: 24,   top: "#16224E", bot: "#3A4E8C", ang: 200 },
];

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// Stars: full at night, gone in the day, ramps tied to sunrise/sunset.
export function starAlphaAt(h: number): number {
  if (h < 5) return 1;
  if (h < 6) return 1 - (h - 5);
  if (h < 18.5) return 0;
  if (h < 19.5) return h - 18.5;
  return 1;
}

// Sun orbit angle in degrees, matching time-tracker's calculateSunAngle. The
// day arc (05:30–19:00) sweeps 270° fast; the night sweeps the rest slow. The
// CSS positions the sun from this single angle (see SunLayer), so the sun rises
// and sets against the bottom-of-screen horizon rather than orbiting the planet.
const DAWN_SEC = 5.5 * SEC_PER_HOUR;
const NIGHT_START_SEC = 19 * SEC_PER_HOUR;
const DAY_ARC_SEC = NIGHT_START_SEC - DAWN_SEC;
const DAY_ANGLE_PER_SEC = 270 / DAY_ARC_SEC;
const NIGHT_ANGLE_PER_SEC = 90 / DAY_ARC_SEC;

export function calculateSunAngle(sec: number): number {
  const t = ((sec % 86400) + 86400) % 86400;
  if (t < DAWN_SEC) return t * NIGHT_ANGLE_PER_SEC;
  if (t < NIGHT_START_SEC) return DAWN_SEC * NIGHT_ANGLE_PER_SEC + (t - DAWN_SEC) * DAY_ANGLE_PER_SEC;
  return (
    DAWN_SEC * NIGHT_ANGLE_PER_SEC +
    DAY_ARC_SEC * DAY_ANGLE_PER_SEC +
    (t - DAWN_SEC - DAY_ARC_SEC) * NIGHT_ANGLE_PER_SEC
  );
}
