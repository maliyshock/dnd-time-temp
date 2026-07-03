// skymath.ts — sky gradient, star and sun time math for the day cycle.
// Ported verbatim from design/project/planet-viz.jsx (lines 16-74), just typed.

import { SEC_PER_HOUR } from "./calendar";

// Start of daylight (06:00). starAlphaAt is 0 at this boundary, so stars are
// invisible here — which is why it doubles as the star-field regeneration point.
export const DAY_START = 6 * SEC_PER_HOUR;

export function hexLerp(fromHex: string, toHex: string, fraction: number): string {
  const fromChannels = [parseInt(fromHex.slice(1, 3), 16), parseInt(fromHex.slice(3, 5), 16), parseInt(fromHex.slice(5, 7), 16)];
  const toChannels = [parseInt(toHex.slice(1, 3), 16), parseInt(toHex.slice(3, 5), 16), parseInt(toHex.slice(5, 7), 16)];
  const channels = fromChannels.map((channel, index) => Math.round(channel + (toChannels[index] - channel) * fraction));
  return `rgb(${channels[0]},${channels[1]},${channels[2]})`;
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

export function skyAt(hour: number): { top: string; bot: string; ang: number } {
  let index = 0;
  while (index < SKY_GRADIENTS.length - 2 && SKY_GRADIENTS[index + 1].h <= hour) index++;
  const lowerStop = SKY_GRADIENTS[index], upperStop = SKY_GRADIENTS[index + 1];
  const fraction = (hour - lowerStop.h) / (upperStop.h - lowerStop.h);
  return {
    top: hexLerp(lowerStop.top, upperStop.top, fraction),
    bot: hexLerp(lowerStop.bot, upperStop.bot, fraction),
    ang: lowerStop.ang + (upperStop.ang - lowerStop.ang) * fraction,
  };
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

// Stars: full at night, gone in the day, ramps tied to sunrise/sunset.
export function starAlphaAt(hour: number): number {
  if (hour < 5) return 1;
  if (hour < 6) return 1 - (hour - 5);
  if (hour < 18.5) return 0;
  if (hour < 19.5) return hour - 18.5;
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
  const secondOfDay = ((sec % 86400) + 86400) % 86400;
  if (secondOfDay < DAWN_SEC) return secondOfDay * NIGHT_ANGLE_PER_SEC;
  if (secondOfDay < NIGHT_START_SEC) return DAWN_SEC * NIGHT_ANGLE_PER_SEC + (secondOfDay - DAWN_SEC) * DAY_ANGLE_PER_SEC;
  return (
    DAWN_SEC * NIGHT_ANGLE_PER_SEC +
    DAY_ARC_SEC * DAY_ANGLE_PER_SEC +
    (secondOfDay - DAWN_SEC - DAY_ARC_SEC) * NIGHT_ANGLE_PER_SEC
  );
}
