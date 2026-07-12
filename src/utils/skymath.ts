import { HOUR } from "../constants/time";
import { SKY_GRADIENTS } from "../constants/sky";

export function hexLerp(fromHex: string, toHex: string, fraction: number): string {
  const fromChannels = [parseInt(fromHex.slice(1, 3), 16), parseInt(fromHex.slice(3, 5), 16), parseInt(fromHex.slice(5, 7), 16)];
  const toChannels = [parseInt(toHex.slice(1, 3), 16), parseInt(toHex.slice(3, 5), 16), parseInt(toHex.slice(5, 7), 16)];
  const channels = fromChannels.map((channel, index) => Math.round(channel + (toChannels[index] - channel) * fraction));

  
return `rgb(${channels[0]},${channels[1]},${channels[2]})`;
}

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

// The day arc (05:30–19:00) sweeps 270° fast; the night sweeps the remaining
// 90° slow. Two speeds so the sun rises and sets against the bottom horizon.
const DAWN_SEC = 5.5 * HOUR;
const NIGHT_START_SEC = 19 * HOUR;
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
