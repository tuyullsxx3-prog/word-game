// sound.js — tiny WebAudio synth blips. No audio files, no network.
// Everything is a short oscillator envelope, created lazily on first use
// so browsers never block the page for audio permission.
let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function blip(freq, dur, type = "sine", vol = 0.12, when = 0) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  stack() {
    blip(520, 0.12, "sine");
    blip(780, 0.16, "sine", 0.1, 0.07);
  },
  error() {
    blip(180, 0.2, "sawtooth", 0.07);
  },
  gust() {
    blip(300, 0.3, "triangle", 0.1);
    blip(220, 0.3, "triangle", 0.08, 0.1);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.22, "sine", 0.12, i * 0.11));
  },
  topple() {
    [400, 320, 240, 160].forEach((f, i) => blip(f, 0.18, "sawtooth", 0.08, i * 0.09));
  },
  tap() {
    blip(660, 0.06, "square", 0.05);
  },
};
