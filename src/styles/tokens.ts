// Design tokens — ported verbatim from design/project/final-ui.jsx and
// design/project/planet-viz.jsx. Canonical values; do not tweak.

import type { EventColor } from "../state/types";

export const FP = {
  ink: "#2B4A60",
  sub: "#7FA3BB",
  subSoft: "#9FB9CB",
  primary: "#3D9BE0",
  primaryDeep: "#2B6A93",
  yellow: "#FFD66B",
  yellowInk: "#7A5A12",
  coral: "#FF8A70",
  coralInk: "#B85C44",
  panel: "#FFFFFF",
  chip: "#EAF5FC",
  chipCoral: "#FDEEE9",
  line: "rgba(110,165,200,0.28)",
  lineSoft: "rgba(110,165,200,0.16)",
  inputBg: "#F4FAFE",
  shadow: "0 3px 0 rgba(40,110,160,0.25)",
  shadowFloat: "0 14px 40px rgba(30,80,130,0.25), 0 3px 0 rgba(40,110,160,0.2)",
  font: "'Fredoka', sans-serif",
  // Display font for the first screen (clock, headings) — matches the
  // time-tracker source. Body/UI text uses `font` (Fredoka). See
  // docs/ui-migration.md. DynaPuff falls back to Fredoka before it loads.
  fontDisplay: "'DynaPuff', 'Fredoka', sans-serif",
} as const;

export interface EventSwatch {
  name: EventColor;
  bg: string;
  text: string;
}

/** Full 13-color event palette (spec §4.3.2). */
export const EVENT_PALETTE: EventSwatch[] = [
  { name: "sky", bg: "#79D2F2", text: "#155E7E" },
  { name: "blue", bg: "#5BB1EE", text: "#FFFFFF" },
  { name: "deep-ocean", bg: "#3D7EC2", text: "#FFFFFF" },
  { name: "blueberry", bg: "#6B7FE3", text: "#FFFFFF" },
  { name: "grape", bg: "#A88BE8", text: "#FFFFFF" },
  { name: "purple", bg: "#8F6FD8", text: "#FFFFFF" },
  { name: "fuchsia", bg: "#E07BD0", text: "#FFFFFF" },
  { name: "tomato", bg: "#FF8A70", text: "#FFFFFF" },
  { name: "cream", bg: "#FFE3B3", text: "#8A6420" },
  { name: "yellow", bg: "#FFD66B", text: "#7A5A12" },
  { name: "green", bg: "#8BD276", text: "#2F5D23" },
  { name: "mint", bg: "#5FD3B2", text: "#0F5C44" },
  { name: "gray", bg: "#AEBFCB", text: "#37495A" },
];

export function swatchOf(color: EventColor): EventSwatch {
  return EVENT_PALETTE.find((swatch) => swatch.name === color) ?? EVENT_PALETTE[0];
}

/** Planet pixel colors (design-spec §5). */
export const PLANET_COLORS = {
  water: "#3D9BE0",
  waterDark: "#2E7DBD",
  land: "#6FCB6A",
  landDark: "#4FA251",
} as const;
