// gusts.js — the wind challenges that hit every third floor.
// A gust never ends a run: failing one only breaks the combo.
const CONTAINS_LETTERS = ["E", "A", "R", "T", "S", "N", "L", "O"];

export function makeGust(rng = Math.random) {
  const roll = rng();
  if (roll < 0.4) {
    const letter = CONTAINS_LETTERS[Math.floor(rng() * CONTAINS_LETTERS.length)];
    return {
      kind: "contains",
      letter,
      text: "GUST! Your next word must contain the letter " + letter,
    };
  }
  if (roll < 0.7) {
    const min = 5 + Math.floor(rng() * 2); // 5 or 6 letters
    return {
      kind: "minlen",
      min,
      text: "GUST! Your next word must be at least " + min + " letters long",
    };
  }
  return {
    kind: "timer",
    seconds: 20,
    text: "GUST! Beat the wind — 20 seconds for your next word",
  };
}

export function gustHint(gust) {
  if (!gust) return "";
  if (gust.kind === "contains") return "Needs the letter " + gust.letter + ".";
  if (gust.kind === "minlen") return "Needs at least " + gust.min + " letters.";
  return "The wind is counting down.";
}
