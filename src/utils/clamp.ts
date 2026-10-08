type Clamp = {
  value: number;
  min: number;
  max: number;
};

export function clamp({ value, min, max }: Clamp) {
  if (min > max) {
    return Math.min(Math.max(value, min), min + 1);
  }

  return Math.min(Math.max(value, min), max);
}
