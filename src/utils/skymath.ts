import { DAY, HOUR } from "../constants/time";
import { DAWN, DAWN_START, DAY_START, NIGHT_START, SKY_GRADIENTS, STAR_FADE_END, SUNSET } from "../constants/sky";

export function hourOfDay(sec: number): number {
  return (((sec % DAY) + DAY) % DAY) / HOUR;
}

type HexLerpArgs = { fromHex: string; toHex: string; fraction: number };

export function hexLerp({ fromHex, toHex, fraction }: HexLerpArgs): string {
  const fromChannels = [parseInt(fromHex.slice(1, 3), 16), parseInt(fromHex.slice(3, 5), 16), parseInt(fromHex.slice(5, 7), 16)];
  const toChannels = [parseInt(toHex.slice(1, 3), 16), parseInt(toHex.slice(3, 5), 16), parseInt(toHex.slice(5, 7), 16)];
  const channels = fromChannels.map((channel, index) => Math.round(channel + (toChannels[index] - channel) * fraction));

  return `rgb(${channels[0]},${channels[1]},${channels[2]})`;
}

export type SkyGradient = { top: string; bot: string; ang: number };

export function skyAt(hour: number): SkyGradient {
  let index = 0;

  while (index < SKY_GRADIENTS.length - 2 && SKY_GRADIENTS[index + 1].h <= hour) index++;
  const lowerStop = SKY_GRADIENTS[index],
    upperStop = SKY_GRADIENTS[index + 1];
  const fraction = (hour - lowerStop.h) / (upperStop.h - lowerStop.h);

  return {
    top: hexLerp({ fromHex: lowerStop.top, toHex: upperStop.top, fraction }),
    bot: hexLerp({ fromHex: lowerStop.bot, toHex: upperStop.bot, fraction }),
    ang: lowerStop.ang + (upperStop.ang - lowerStop.ang) * fraction,
  };
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

// TODO: can be simplified
// Stars: full at night, gone in the day, ramps tied to sunrise/sunset.
export function starAlphaAt(hour: number): number {
  if (hour < DAWN_START) return 1;
  if (hour < DAY_START) return 1 - (hour - DAWN_START);
  if (hour < SUNSET) return 0;
  if (hour < STAR_FADE_END) return hour - SUNSET;

  return 1;
}

// The day arc (05:30–19:00) sweeps 270° fast; the night sweeps the remaining
// 90° slow. Two speeds so the sun rises and sets against the bottom horizon.
const DAY_ARC_DEGREES = 270;
const NIGHT_ARC_DEGREES = 90;
const DAY_ARC_HOURS = NIGHT_START - DAWN;
const DAY_DEGREES_PER_HOUR = DAY_ARC_DEGREES / DAY_ARC_HOURS;
const NIGHT_DEGREES_PER_HOUR = NIGHT_ARC_DEGREES / DAY_ARC_HOURS;

export function calculateSunAngle(sec: number): number {
  const hour = hourOfDay(sec);

  if (hour < DAWN) return hour * NIGHT_DEGREES_PER_HOUR;
  if (hour < NIGHT_START) return DAWN * NIGHT_DEGREES_PER_HOUR + (hour - DAWN) * DAY_DEGREES_PER_HOUR;

  return DAWN * NIGHT_DEGREES_PER_HOUR + DAY_ARC_HOURS * DAY_DEGREES_PER_HOUR + (hour - NIGHT_START) * NIGHT_DEGREES_PER_HOUR;
}
