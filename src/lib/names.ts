// Fantasy world name generator — "Tumblewick" / "Eldermoor" / "Umbra Sigil" flavor.

const PREFIXES = [
  "Tumble",
  "Elder",
  "Umbra",
  "Ember",
  "Thorn",
  "Gloam",
  "Briar",
  "Sable",
  "Hollow",
  "Wisp",
  "Aster",
  "Raven",
] as const;

const SUFFIXES = [
  "wick",
  "moor",
  "fell",
  "vale",
  "mere",
  "shade",
  "spire",
  "down",
  "reach",
  "weald",
  "fen",
  "crest",
] as const;

const SECOND_WORDS = [
  "Sigil",
  "Hollow",
  "Spire",
  "Vale",
  "Crown",
  "Reach",
  "Mire",
  "Glen",
  "Keep",
  "Moor",
  "Ward",
  "Fen",
] as const;

function pick<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))];
}

export function randomWorldName(rand: () => number = Math.random): string {
  const prefix = pick(PREFIXES, rand);
  // Mostly fused single words ("Tumblewick"), sometimes two words ("Umbra Sigil").
  if (rand() < 0.7) return prefix + pick(SUFFIXES, rand);
  return `${prefix} ${pick(SECOND_WORDS, rand)}`;
}
