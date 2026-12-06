# Wordspire

[![competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=word-game)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tuyullsxx3-prog/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=word-game)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tuyullsxx3-prog/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=word-game)

Stack words. Raise a tower. Beat the wind.

**Wordspire** is a word-chain tower builder: the tower starts on a seed word
(e.g. LIGHT), and every word you stack must start with the last letter of the
word below it. Reach floor 10 to complete the spire.

## How to play

1. The tower starts on a seed word, e.g. LIGHT.
2. Your word must start with the seed's last letter — LIGHT ends in T, so play TOWER.
3. TOWER ends in R, so next play RAIN, then NIGHT, and so on.
4. Words must be real (2,145-word built-in dictionary), at least 3 letters, and never repeated in one climb.
5. Every 3rd floor brings a **gust** challenge (must contain a letter, minimum length, or a 20-second timer). Failing a gust only breaks your combo.
6. Three wrong words topple the tower. Reach floor 10 to complete the spire and earn 1–3 stars.

## Scoring

- 10 points per letter, +10 per rare letter (Q, Z, X, J, K)
- Combo multiplier up to x5 for clean streaks
- Stars by final score: 800+ = 2 stars, 1200+ = 3 stars

## Modes

- **Climb** — 10 floors, win by completing the spire
- **Endless** — chain until 3 mistakes
- **Daily** — one shared seed word per day

## Controls

Type on your keyboard or tap the letter rack (the blue tile is always the
letter your next word needs). Best score is saved on your device. Sound is a
small WebAudio synth — no audio files.

## Run it

Open `game/index.html` in desktop Chrome. No install, no network, no build
step — static files only. Screenshot stages are available at
`game/index.html?shot=1` (cover), `?shot=2` (mid-climb), `?shot=3` (gust),
`?shot=4` (completed spire).

## Structure

- `game/index.html` + `game/style.css` — page and night-sky styling
- `game/src/words.js` — the dictionary and seed words
- `game/src/state.js` — pure game rules (chain, scoring, mistakes)
- `game/src/gusts.js` — wind challenges
- `game/src/tower.js` — tower rendering
- `game/src/rack.js` — letter rack
- `game/src/sound.js` — WebAudio blips
- `game/src/shots.js` — deterministic screenshot stages
- `game/src/main.js` — wiring: input, HUD, modes, overlays
- `main.ts` — builds the submission dossier
