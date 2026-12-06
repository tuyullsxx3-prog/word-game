// shots.js — deterministic staged states for the ?shot= screenshot mode.
// Each shot is a real game state built through the same acceptWord rules
// as live play, so the screenshots show honest, reachable positions.
//   shot=1  cover: title card over a half-built spire
//   shot=2  gameplay: mid-climb at floor 6, rack and score visible
//   shot=3  gust: a wind challenge banner with its countdown
//   shot=4  finale: completed 10-floor spire, stars and final score
import { newGame, acceptWord } from "./state.js";

const COVER_CHAIN = ["TOWER", "RAIN", "NIGHT", "TRAIN"];
const MID_CHAIN = [...COVER_CHAIN, "NOBLE"];
const FULL_CHAIN = [...MID_CHAIN, "EAGLE", "EARTH", "HORSE", "EGG"];

function buildChain(chain) {
  const state = newGame("climb", "LIGHT");
  for (const w of chain) acceptWord(state, w);
  return state;
}

export function stageShot(shot) {
  if (shot === "1") {
    return { state: buildChain(COVER_CHAIN), overlay: "title", gust: null };
  }
  if (shot === "3") {
    const state = buildChain(MID_CHAIN);
    state.gust = {
      kind: "contains",
      letter: "E",
      text: "GUST! Your next word must contain the letter E",
    };
    state.gustDeadline = Date.now() + 20000;
    return { state, overlay: "none", gust: state.gust };
  }
  if (shot === "4") {
    const state = buildChain(FULL_CHAIN);
    return { state, overlay: "win", gust: null };
  }
  // Default: shot 2, the mid-climb gameplay view.
  return { state: buildChain(MID_CHAIN), overlay: "none", gust: null };
}
