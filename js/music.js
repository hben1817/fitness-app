// Workout music, made live in the browser with the Web Audio API.
// Nothing is downloaded and there is no licence to worry about: the drums,
// bass and synths are generated from scratch while you train.
// 128 BPM, minor key, with the arrangement changing every 8 bars.

import * as store from "./store.js";

const BPM = 128;
const STEP = 60 / BPM / 4; // 16th note
const LOOKAHEAD = 0.12;

// Am, F, C, G as MIDI roots, with chord tones
const PROG = [
  { root: 45, notes: [57, 60, 64] },
  { root: 41, notes: [57, 60, 65] },
  { root: 48, notes: [55, 60, 64] },
  { root: 43, notes: [55, 59, 62] },
];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let ctx = null, master = null, comp = null, noiseBuf = null;
let timer = null, nextTime = 0, step = 0, playing = false;
const listeners = new Set();

export const prefs = () => {
  const m = store.get().meta;
  if (!m.music) m.music = { on: true, vol: 0.6 };
  return m.music;
};
export const isPlaying = () => playing;
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const emit = () => listeners.forEach((f) => f(playing));

function setup() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = prefs().vol * 0.8;
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// ---------- Instruments ----------
function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(1, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.36);
}
function noise(t, dur, type, freq, vol) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.01);
}
const clap = (t) => { noise(t, 0.18, "bandpass", 1500, 0.55); noise(t + 0.01, 0.12, "bandpass", 2200, 0.3); };
const hat = (t, open) => noise(t, open ? 0.16 : 0.04, "highpass", 8000, open ? 0.18 : 0.12);
function bass(t, m, dur) {
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = "sawtooth"; o.frequency.value = hz(m);
  f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + dur); f.Q.value = 6;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function stab(t, notes, dur, vol = 0.07) {
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  f.connect(g).connect(master);
  for (const m of notes) for (const det of [-8, 8]) {
    const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(m); o.detune.value = det;
    o.connect(f); o.start(t); o.stop(t + dur + 0.02);
  }
}
function lead(t, m, dur) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "square"; o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

// ---------- Arrangement ----------
// 64-bar loop of 8-bar sections: intro, build, drop, groove, break, drop, groove, outro-ish
const SECTIONS = ["intro", "build", "drop", "groove", "break", "drop", "groove", "build"];

function play16(s, t) {
  const bar = Math.floor(s / 16), pos = s % 16;
  const section = SECTIONS[Math.floor(bar / 8) % SECTIONS.length];
  const chord = PROG[bar % 4];
  const full = section === "drop" || section === "groove";
  const lastBarOfSection = bar % 8 === 7;

  // drums
  if (section !== "break" && pos % 4 === 0) kick(t);
  if (section === "break" && pos === 0) kick(t);
  if (section !== "intro" && (pos === 4 || pos === 12)) clap(t);
  if (section === "build" && lastBarOfSection && pos >= 8) clap(t); // snare roll into the next section
  if (pos % 2 === 0 && section !== "break") hat(t, pos % 4 === 2 && full);
  if (full && pos % 2 === 1) hat(t, false);

  // bass: off-beat pumping eighths
  if (section !== "break" && section !== "intro" && pos % 4 === 2) bass(t, chord.root, STEP * 1.8);
  if (full && pos % 4 === 0) bass(t, chord.root + 12, STEP * 0.9);

  // chords
  if (section === "break" && pos === 0) stab(t, chord.notes, STEP * 15, 0.06);
  if (section !== "break" && section !== "intro" && (pos === 2 || pos === 6 || pos === 10 || pos === 14)) stab(t, chord.notes, STEP * 1.5);

  // lead arpeggio in the big sections
  if (full && pos % 2 === 0) {
    const arp = [...chord.notes, chord.notes[1] + 12];
    lead(t, arp[(pos / 2) % arp.length] + 12, STEP * 1.6);
  }
}

function schedule() {
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    play16(step, nextTime);
    nextTime += STEP;
    step++;
  }
}

/** Start the music. Call from a tap or click so the browser allows sound. */
export function start() {
  if (playing) return;
  try {
    setup();
    if (ctx.state === "suspended") ctx.resume();
    master.gain.setValueAtTime(prefs().vol * 0.8, ctx.currentTime);
    nextTime = ctx.currentTime + 0.08;
    step = 0;
    timer = setInterval(schedule, 25);
    schedule();
    playing = true;
    emit();
  } catch (e) {
    console.warn("Music could not start", e);
  }
}

export function stop() {
  if (!playing) return;
  clearInterval(timer); timer = null;
  playing = false;
  if (ctx && master) {
    const t = ctx.currentTime;
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0.0001, t + 0.3);
  }
  emit();
}

export function toggle() {
  const p = prefs();
  if (playing) { stop(); p.on = false; } else { start(); p.on = true; }
  store.save();
}

export function setVolume(v) {
  const p = prefs();
  p.vol = Math.max(0, Math.min(1, v));
  store.save();
  if (ctx && master && playing) master.gain.setTargetAtTime(p.vol * 0.8, ctx.currentTime, 0.05);
}
