// main.js — wires Wordspire together: input, HUD, tower, rack, gusts,
// wind particles, overlays, modes, best scores and the ?shot= stage mode.
import { WORDS, SEEDS, isWord } from "./words.js";
import {
  newGame, requiredLetter, checkWord, acceptWord, rejectWord,
  starsFor, isGustFloor, bestKey, CLIMB_GOAL, MAX_MISTAKES,
} from "./state.js";
import { makeGust, gustHint } from "./gusts.js";
import { sfx, setSoundEnabled, isSoundEnabled } from "./sound.js";
import { renderTower } from "./tower.js";
import { renderRack } from "./rack.js";
import { stageShot } from "./shots.js";

const $ = (id) => document.getElementById(id);
const els = {
  wind: $("wind"), score: $("score"), combo: $("combo"), floor: $("floor"),
  best: $("best"), mistakes: $("mistakes"), modeLabel: $("mode-label"),
  banner: $("gust-banner"), tower: $("tower"), ground: $("ground"),
  seedLabel: $("seed-label"), feedback: $("feedback"), rack: $("rack"),
  input: $("word-input"), submit: $("submit-btn"), clear: $("clear-btn"),
  sound: $("sound-btn"), overlay: $("overlay"),
};

let state = newGame("climb");
let lastPoints = null;
let gustTimer = null;

// ---------- daily seed ----------
function dailySeed() {
  const d = new Date();
  const key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { seed: SEEDS[h % SEEDS.length], key };
}

// ---------- wind particles ----------
const flakes = [];
function initWind() {
  const c = els.wind;
  const ctx = c.getContext("2d");
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize();
  addEventListener("resize", resize);
  for (let i = 0; i < 70; i++) {
    flakes.push({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.35 + 0.08,
      drift: Math.random() * 0.4 - 0.2, tw: Math.random() * Math.PI * 2,
    });
  }
  (function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const f of flakes) {
      f.x += f.s + f.drift; f.y += 0.08; f.tw += 0.02;
      if (f.x > c.width + 4) f.x = -4;
      if (f.y > c.height + 4) f.y = -4;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(f.tw);
      ctx.fillStyle = "#cfe4ff";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  })();
}

// ---------- HUD / render ----------
function bestScore() {
  return Number(localStorage.getItem(bestKey(state.mode)) || 0);
}
function saveBest() {
  if (state.score > bestScore()) {
    localStorage.setItem(bestKey(state.mode), String(state.score));
  }
}

function render() {
  els.score.textContent = state.score;
  els.combo.textContent = "x" + Math.max(1, Math.min(state.combo + 1, 5));
  els.combo.classList.toggle("hot", state.combo >= 2);
  els.floor.textContent = state.mode === "endless"
    ? state.tower.length + " FLOORS"
    : state.tower.length + " / " + CLIMB_GOAL;
  els.best.textContent = Math.max(bestScore(), state.score);
  els.mistakes.textContent = "♥".repeat(MAX_MISTAKES - state.mistakes) + "♡".repeat(state.mistakes);
  els.modeLabel.textContent = state.mode.toUpperCase() + (state.mode === "daily" ? " · " + state.dateKey : "");
  els.seedLabel.textContent = "SEED " + state.seed + "  ·  NEXT LETTER " + requiredLetter(state);
  renderTower(els.tower, state, lastPoints);
  renderRack(els.rack, requiredLetter(state), onTile);
  if (state.gust) {
    els.banner.classList.remove("hidden");
    els.banner.textContent = state.gust.text + gustCountdown();
  } else {
    els.banner.classList.add("hidden");
  }
  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === state.mode);
  });
}

function gustCountdown() {
  if (state.gust && state.gust.kind === "timer" && state.gustDeadline) {
    const left = Math.max(0, Math.ceil((state.gustDeadline - Date.now()) / 1000));
    return " — " + left + "s left";
  }
  return "";
}

function say(msg, kind = "") {
  els.feedback.textContent = msg;
  els.feedback.className = kind;
}

// ---------- gusts ----------
function maybeStartGust() {
  if (state.over || !isGustFloor(state)) return;
  state.gust = makeGust();
  if (state.gust.kind === "timer") state.gustDeadline = Date.now() + state.gust.seconds * 1000;
  sfx.gust();
  say(state.gust.text + ". Failing it only breaks your combo.", "");
}

function tickGust() {
  if (!state.gust) return;
  if (state.gust.kind === "timer" && state.gustDeadline && Date.now() > state.gustDeadline) {
    rejectWord(state, true); // timer ran out: combo breaks, run goes on
    state.gust = null;
    state.gustDeadline = 0;
    say("The wind beat you — combo broken, but the tower stands. Keep climbing!", "bad");
    sfx.error();
    render();
    return;
  }
  if (state.gust) render();
}

// ---------- submitting words ----------
const HINTS = {
  short: "Too short — words need at least 3 letters.",
  long: "Too long — 12 letters max.",
  repeat: "Already used in this climb — try a fresh word.",
  unknown: "Not in the Wordspire dictionary — try another word.",
};

function submitWord() {
  if (state.over) return;
  const raw = els.input.value;
  const res = checkWord(state, raw);
  if (!res.ok) {
    if (res.reason === "letter") {
      say("Must start with " + res.need + " — the top word ends in " + res.need + ".", "bad");
    } else if (res.reason === "gust") {
      say("Gust blocks it: " + gustHint(res.gust), "bad");
    } else {
      say(HINTS[res.reason] || "That word does not fit.", "bad");
    }
    rejectWord(state, res.reason === "gust");
    sfx.error();
    els.input.value = "";
    els.input.focus();
    render();
    if (state.over) showTopple();
    return;
  }
  const pts = acceptWord(state, raw);
  lastPoints = pts.total;
  els.input.value = "";
  els.input.focus();
  sfx.stack();
  const rareNote = pts.rare ? " (+" + pts.rare * 10 + " rare-letter bonus)" : "";
  say("+" + pts.total + " — " + raw.trim().toUpperCase() + " stacked! x" + pts.mult + " combo" + rareNote, "good");
  maybeStartGust();
  render();
  if (state.won) {
    saveBest();
    sfx.win();
    showWin();
  }
}

function onTile(ch) {
  if (state.over) return;
  if (ch === "⌫") {
    els.input.value = els.input.value.slice(0, -1);
  } else {
    els.input.value = (els.input.value + ch).slice(0, 12);
  }
  sfx.tap();
  els.input.focus();
}

// ---------- overlays ----------
function showCard(html, mode = "") {
  els.overlay.innerHTML = html;
  els.overlay.className = mode;
}
function hideOverlay() {
  els.overlay.className = "hidden";
  els.overlay.innerHTML = "";
}

function titleCard() {
  return `<div class="card">
    <h1>WORDSPIRE</h1>
    <p class="tagline">Stack words. Raise a tower. Beat the wind.</p>
    <div class="rules">
      <b>Chain:</b> every word must start with the last letter of the word below it.<br>
      <b>Score:</b> 10 points per letter, bonus for rare letters (Q Z X J K), combo multiplier for clean streaks.<br>
      <b>Gusts:</b> every 3rd floor the wind sets a challenge — miss it and only your combo breaks.<br>
      <b>3 mistakes</b> and the tower topples. Finish all 10 floors to complete the spire.
    </div>
    <div class="btn-row"><button type="button" id="play-btn">START CLIMBING</button></div>
    <p class="fine">Type on your keyboard or tap the letter rack. Best score is saved on this device.</p>
  </div>`;
}

function howtoCard() {
  return `<div class="card">
    <h2>HOW TO PLAY</h2>
    <div class="rules">
      <b>1.</b> The tower starts on a seed word, e.g. LIGHT.<br>
      <b>2.</b> Your word must start with the seed's last letter — LIGHT ends in T, so play TOWER.<br>
      <b>3.</b> TOWER ends in R, so next play RAIN, then NIGHT, and so on.<br>
      <b>4.</b> Words must be real, at least 3 letters, and never repeated in one climb.<br>
      <b>5.</b> Every 3rd floor brings a gust challenge. Failing a gust only breaks your combo.<br>
      <b>6.</b> Three wrong words topple the tower. Reach floor 10 to complete the spire and earn stars.
    </div>
    <div class="btn-row"><button type="button" id="close-btn">GOT IT</button></div>
    <p class="fine">Modes: CLIMB — 10 floors. ENDLESS — chain until 3 mistakes. DAILY — one shared seed word per day.</p>
  </div>`;
}

function showWin() {
  const stars = starsFor(state.score);
  showCard(`<div class="card">
    <h2>SPIRE COMPLETE!</h2>
    <div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>
    <p class="big-score">SCORE ${state.score}</p>
    <p class="tagline">${state.tower.length} floors · best ${Math.max(bestScore(), state.score)}</p>
    <div class="btn-row"><button type="button" id="again-btn">CLIMB AGAIN</button></div>
  </div>`);
  $("again-btn").addEventListener("click", () => { hideOverlay(); startGame(state.mode); });
}

function showTopple() {
  saveBest();
  sfx.topple();
  showCard(`<div class="card">
    <h2>THE TOWER TOPPLED!</h2>
    <p class="tagline">Three wrong words brought it down at floor ${state.tower.length}.</p>
    <p class="big-score">SCORE ${state.score}</p>
    <div class="btn-row"><button type="button" id="retry-btn">RETRY</button></div>
    <p class="fine">Tip: the blue tile on the rack is always the letter your next word needs.</p>
  </div>`);
  $("retry-btn").addEventListener("click", () => { hideOverlay(); startGame(state.mode); });
}

// ---------- modes / start ----------
function startGame(mode, seedWord = null) {
  if (mode === "daily") {
    const d = dailySeed();
    state = newGame("daily", d.seed, d.key);
  } else {
    state = newGame(mode, seedWord);
  }
  lastPoints = null;
  els.input.value = "";
  hideOverlay();
  say("Type a word that starts with " + requiredLetter(state) + ".");
  render();
  els.input.focus();
}

// ---------- shot mode ----------
function applyShot() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return false;
  const staged = stageShot(shot);
  state = staged.state;
  lastPoints = null;
  if (staged.overlay === "title") {
    // Compact cover card docked at the top so the half-built spire
    // below it stays visible in the screenshot.
    showCard(titleCard(), "cover-mode");
    $("play-btn")?.remove();
  } else if (staged.overlay === "win") {
    // Compact win card docked at the bottom so the full spire shows.
    showWin();
    els.overlay.className = "win-mode";
  } else hideOverlay();
  render();
  return true;
}

// ---------- boot ----------
function boot() {
  initWind();
  els.submit.addEventListener("click", submitWord);
  els.clear.addEventListener("click", () => { els.input.value = ""; els.input.focus(); });
  els.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitWord();
  });
  els.sound.addEventListener("click", () => {
    setSoundEnabled(!isSoundEnabled());
    els.sound.textContent = isSoundEnabled() ? "SOUND ON" : "SOUND OFF";
  });
  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.addEventListener("click", () => startGame(b.dataset.mode));
  });
  $("howto-btn").addEventListener("click", () => {
    showCard(howtoCard());
    $("close-btn").addEventListener("click", hideOverlay);
  });
  gustTimer = setInterval(tickGust, 250);
  if (!applyShot()) {
    startGame("climb");
    showCard(titleCard());
    $("play-btn").addEventListener("click", () => { hideOverlay(); els.input.focus(); });
  }
}

boot();
