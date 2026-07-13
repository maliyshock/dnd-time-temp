import {
  SIZE_THRESHOLD,
  STAR_MIN_SIZE,
  STAR_MAX_SIZE,
  MIN_STARS,
  MAX_STARS,
  STARS_DICTIONARY,
  type StarVariation,
  type StarDictionaryItem,
} from "../constants/stars";

type RandomBetweenArgs = {
  random: () => number;
  min: number;
  max: number;
  round?: boolean;
};

function randomBetween({ random, min, max, round = true }: RandomBetweenArgs): number {
  const value = random() * (max - min) + min;


return round ? Math.round(value) : value;
}

function buildProbabilityPool(items: StarDictionaryItem[], scale = 100): StarVariation[] {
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

export type Star = {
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
};

const VARIATION_POOL = buildProbabilityPool(STARS_DICTIONARY);

export function createStar(id: number, random: () => number): Star {
  const variation = VARIATION_POOL[randomBetween({ random, min: 0, max: VARIATION_POOL.length - 1 })];
  const color = STARS_DICTIONARY.find((item) => item.name === variation)?.color ?? "#fff";
  const size = randomBetween({ random, min: STAR_MIN_SIZE, max: STAR_MAX_SIZE });
  const isSpike = size > SIZE_THRESHOLD;


return {
    id,
    variation,
    color,
    size,
    isSpike,
    positionX: randomBetween({ random, min: 0, max: 100 }),
    positionY: randomBetween({ random, min: 0, max: 100 }),
    rotation: randomBetween({ random, min: 0, max: 359 }),
    opacity: isSpike ? randomBetween({ random, min: 0.25, max: 0.85, round: false }) : 1,
    pulseDuration: randomBetween({ random, min: 2.5, max: 4, round: false }),
    pulseDelay: randomBetween({ random, min: 0, max: 1, round: false }),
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
