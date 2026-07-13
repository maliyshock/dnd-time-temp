export const MIDNIGHT = 0;
export const DAWN_START = 5;
export const DAWN = 5.5;
export const DAY_START = 6;
export const MORNING = 7;
export const SUNSET_START = 18;
export const SUNSET = 18.5;
export const NIGHT_START = 19;
export const STAR_FADE_END = 19.5;
export const DAY_END = 24;

/** Star visibility above this counts as night (mid-dawn / mid-dusk switch). */
export const NIGHT_STAR_ALPHA_MIN = 0.5;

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
  { name: "ZERO_TIME", h: MIDNIGHT, top: "#0f0c29", bot: "#302b63", ang: 45 },
  { name: "DAWN_START", h: DAWN_START, top: "#4b6cb7", bot: "#182848", ang: 45 },
  { name: "DAWN", h: DAWN, top: "#FF7E5F", bot: "#2B4C7E", ang: 45 },
  { name: "DAY_START", h: DAY_START, top: "#2B82E4", bot: "#1E6BFF", ang: 65 },
  { name: "MORNING", h: MORNING, top: "#00BFFF", bot: "#1E90FF", ang: 70 },
  { name: "SUNSET_START", h: SUNSET_START, top: "#003582", bot: "#245399", ang: 100 },
  { name: "SUNSET", h: SUNSET, top: "#a18cd1", bot: "#fbc2eb", ang: 100 },
  { name: "NIGHT_START", h: NIGHT_START, top: "#182848", bot: "#4b6cb7", ang: 135 },
  { name: "END", h: DAY_END, top: "#0f0c29", bot: "#302b63", ang: 135 },
];
