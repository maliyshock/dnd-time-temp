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

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

export function randomWorldName(random: () => number = Math.random): string {
  const prefix = pick(PREFIXES, random);
  // Mostly fused single words ("Tumblewick"), sometimes two words ("Umbra Sigil").
  if (random() < 0.7) return prefix + pick(SUFFIXES, random);
  return `${prefix} ${pick(SECOND_WORDS, random)}`;
}
