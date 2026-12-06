// state.js — the pure rules of Wordspire. No DOM here, so Node can test it.
// A climb is a stack of words. Each new word must start with the last
// letter of the word below it, be in the list, and never repeat.
import { isWord, randomSeed } from "./words.js";

export const RARE = new Set(["Q", "Z", "X", "J", "K"]);
export const CLIMB_GOAL = 10;
export const MAX_MISTAKES = 3;

export function newGame(mode = "climb", seedWord = null, dateKey = null) {
  const seed = (seedWord || randomSeed()).toUpperCase();
  return {
    mode,
    seed,
    dateKey,
    tower: [seed], // tower[0] is the seed floor; accepted words append above it
    used: new Set([seed]),
    score: 0,
    combo: 0, // consecutive accepted words without a mistake
    mistakes: 0,
    over: false,
    won: false,
    gust: null, // active gust challenge, or null
    gustDeadline: 0,
    floorsBuilt: 0, // accepted words this run
  };
}

export function requiredLetter(state) {
  const top = state.tower[state.tower.length - 1];
  return top[top.length - 1];
}

export function wordPoints(word, comboBefore) {
  const upper = word.toUpperCase();
  let rare = 0;
  for (const ch of upper) if (RARE.has(ch)) rare += 1;
  const base = upper.length * 10 + rare * 10;
  const mult = Math.min(1 + comboBefore, 5);
  return { base, rare, mult, total: base * mult };
}

// Check one submitted word. Returns { ok, reason, points }.
// reason is a short machine key; the UI turns it into a readable hint.
export function checkWord(state, raw) {
  const word = (raw || "").trim().toUpperCase();
  if (word.length < 3) return { ok: false, reason: "short" };
  if (word.length > 12) return { ok: false, reason: "long" };
  if (word[0] !== requiredLetter(state)) {
    return { ok: false, reason: "letter", need: requiredLetter(state) };
  }
  if (state.used.has(word)) return { ok: false, reason: "repeat" };
  if (!isWord(word)) return { ok: false, reason: "unknown" };
  if (state.gust) {
    const g = state.gust;
    if (g.kind === "contains" && !word.includes(g.letter)) {
      return { ok: false, reason: "gust", gust: g };
    }
    if (g.kind === "minlen" && word.length < g.min) {
      return { ok: false, reason: "gust", gust: g };
    }
  }
  return { ok: true, points: wordPoints(word, state.combo) };
}

// Apply an accepted word. Mutates and returns the state.
export function acceptWord(state, raw) {
  const word = raw.trim().toUpperCase();
  const pts = wordPoints(word, state.combo);
  state.tower.push(word);
  state.used.add(word);
  state.score += pts.total;
  state.combo += 1;
  state.floorsBuilt += 1;
  state.gust = null;
  state.gustDeadline = 0;
  if (state.mode === "climb" && state.tower.length >= CLIMB_GOAL) {
    // Seed is floor 1, so 9 stacked words finish the 10-floor spire.
    state.won = true;
    state.over = true;
  }
  return pts;
}

// Apply a rejected word. A mistake breaks the combo and counts toward
// the three-strike topple. A gust failure only breaks the combo.
export function rejectWord(state, gustOnly = false) {
  state.combo = 0;
  if (!gustOnly) {
    state.mistakes += 1;
    if (state.mistakes >= MAX_MISTAKES) state.over = true;
  }
  return state;
}

export function starsFor(score) {
  if (score >= 1200) return 3;
  if (score >= 800) return 2;
  return 1;
}

export function isGustFloor(state) {
  // After every 3rd accepted word the next word faces a gust:
  // tower heights 4, 7 and 10 in climb, every 3rd word in endless.
  return state.floorsBuilt > 0 && state.floorsBuilt % 3 === 0;
}

export function bestKey(mode) {
  return "wordspire-best-" + mode;
}
