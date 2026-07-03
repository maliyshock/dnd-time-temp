import { HOUR } from "./time";

// Start of daylight (06:00). starAlphaAt is 0 at this boundary, so stars are
// invisible here — which is why it doubles as the star-field regeneration point.
export const DAY_START = 6 * HOUR;

export type SkyStop = {
  name: string;
  h: number;
  top: string;
  bot: string;
  ang: number;
};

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
