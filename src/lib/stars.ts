export type StarVariation = "default" | "broken" | "blue" | "green" | "yellow" | "orange";

export interface StarDictionaryItem {
  name: StarVariation;
  chance: number;
  color: string;
}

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

function randomBetween(random: () => number, min: number, max: number, round = true): number {
  const value = random() * (max - min) + min;
  return round ? Math.round(value) : value;
}

export function buildProbabilityPool(items: StarDictionaryItem[], scale = 100): StarVariation[] {
  const totalChance = items.reduce((sum, item) => sum + item.chance, 0);
  return items.flatMap(({ name, chance }) => {
    const count = Math.round((chance / totalChance) * scale);
    return Array<StarVariation>(count).fill(name);
  });
}

export function getStarsAmount(width: number, height: number): number {
  const diagonal = Math.hypot(width, height);
  const raw = Math.round(diagonal / (width < 480 ? 8 : 10));
  return Math.max(MIN_STARS, Math.min(MAX_STARS, raw));
}

export interface Star {
  id: number;
  variation: StarVariation;
  color: string;
  size: number;
  isSpike: boolean;
  positionX: number;
  positionY: number;
  rotation: number;
  opacity: number;
  pulseDuration: number;
  pulseDelay: number;
}

const VARIATION_POOL = buildProbabilityPool(STARS_DICTIONARY);

export function createStar(id: number, random: () => number): Star {
  const variation = VARIATION_POOL[randomBetween(random, 0, VARIATION_POOL.length - 1)];
  const color = STARS_DICTIONARY.find((item) => item.name === variation)?.color ?? "#fff";
  const size = randomBetween(random, STAR_MIN_SIZE, STAR_MAX_SIZE);
  const isSpike = size > SIZE_THRESHOLD;
  return {
    id,
    variation,
    color,
    size,
    isSpike,
    positionX: randomBetween(random, 0, 100),
    positionY: randomBetween(random, 0, 100),
    rotation: randomBetween(random, 0, 359),
    opacity: isSpike ? randomBetween(random, 0.25, 0.85, false) : 1,
    pulseDuration: randomBetween(random, 2.5, 4, false),
    pulseDelay: randomBetween(random, 0, 1, false),
  };
}

// Cheap box-shadow-like glow around large stars.
export function starGlow(color: string): string {
  const hex = color.length === 4
    ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
    : color;
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return `radial-gradient(circle at center, rgba(${red}, ${green}, ${blue}, 0.15) 0, rgba(${red}, ${green}, ${blue}, 0) 75%)`;
}
