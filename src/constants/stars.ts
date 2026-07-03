export type StarVariation = "default" | "broken" | "blue" | "green" | "yellow" | "orange";

export type StarDictionaryItem = {
  name: StarVariation;
  chance: number;
  color: string;
};

// Above this size a star is drawn as a spiked (rayed) shape.
export const SIZE_THRESHOLD = 12;
export const STAR_MIN_SIZE = 4;
export const STAR_MAX_SIZE = 24;
export const MIN_STARS = 120;
export const MAX_STARS = 250;

// Chances are given in percent.
export const STARS_DICTIONARY: StarDictionaryItem[] = [
  { name: "broken", chance: 5, color: "#ff588e" },
  { name: "default", chance: 10, color: "#fff" },
  { name: "blue", chance: 15, color: "#58d8ff" },
  { name: "orange", chance: 10, color: "#ff8a58" },
  { name: "yellow", chance: 10, color: "#ffc900" },
  { name: "green", chance: 15, color: "#95ff58" },
];
