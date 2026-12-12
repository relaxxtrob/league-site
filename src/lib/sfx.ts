"use client";
// Tiny synthesized sound effects for the Tale of the Tape intro. Off unless the visitor turns them on.
// Browsers only allow sound after a tap or click, so the context is created/resumed on a user gesture.

const KEY = "tott-sound";
let ctx: AudioContext | null = null;
let unlockBound = false;

export const soundOn = () => typeof window !== "undefined" && localStorage.getItem(KEY) === "on";

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** Call on a user gesture (the toggle) and once on page load to resume on the first tap. */
export function unlockAudio() {
  if (!soundOn()) return;
  const c = getCtx();
  if (c && c.state === "suspended") c.resume().catch(() => {});
  if (!unlockBound) {
    unlockBound = true;
    const go = () => getCtx()?.resume().catch(() => {});
    for (const ev of ["pointerdown", "keydown", "touchstart"]) window.addEventListener(ev, go, { passive: true });
  }
}

export function setSound(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  if (on) unlockAudio();
}

function noise(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}

function ready() {
  if (!soundOn()) return null;
  const c = getCtx();
  return c && c.state === "running" ? c : null;
}

export function whoosh(delay = 0, vol = 0.25) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = noise(c, 0.45);
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(3500, t + 0.35);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + 0.45);
}

export function impact(delay = 0, vol = 0.8) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay;
  // Low boom
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.45);
  const og = c.createGain();
  og.gain.setValueAtTime(vol, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(og).connect(c.destination);
  o.start(t);
  o.stop(t + 0.62);
  // Crack
  const n = noise(c, 0.25);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 2500;
  const ng = c.createGain();
  ng.gain.setValueAtTime(vol * 0.7, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  n.connect(lp).connect(ng).connect(c.destination);
  n.start(t);
  n.stop(t + 0.25);
}

/** A cartoon flush for the Toilet Bowl: a falling, gurgling noise swirl. */
export function flush(delay = 0, vol = 0.3) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = noise(c, 1.3);
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 3;
  f.frequency.setValueAtTime(1800, t);
  f.frequency.exponentialRampToValueAtTime(180, t + 1.2);
  const lfo = c.createOscillator();
  lfo.frequency.value = 9;
  const lg = c.createGain();
  lg.gain.value = 250;
  lfo.connect(lg).connect(f.frequency);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
  src.connect(f).connect(g).connect(c.destination);
  lfo.start(t);
  lfo.stop(t + 1.3);
  src.start(t);
  src.stop(t + 1.3);
}

/** A bigger knockout-style hit: boom, crack and a short echo tail. */
export function bigHit(delay = 0, vol = 0.9) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay;
  const out = c.createGain();
  out.gain.value = 1;
  const echo = c.createDelay();
  echo.delayTime.value = 0.13;
  const fb = c.createGain();
  fb.gain.value = 0.35;
  out.connect(c.destination);
  out.connect(echo);
  echo.connect(fb).connect(echo);
  echo.connect(c.destination);
  const o = c.createOscillator();
  o.type = "triangle";
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(30, t + 0.5);
  const og = c.createGain();
  og.gain.setValueAtTime(vol, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.72);
  const n = noise(c, 0.35);
  const ws = c.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = (i / 128) - 1; curve[i] = Math.tanh(4 * x); }
  ws.curve = curve;
  const ng = c.createGain();
  ng.gain.setValueAtTime(vol * 0.6, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  n.connect(ws).connect(ng).connect(out);
  n.start(t);
  n.stop(t + 0.35);
  // Disconnect the echo loop once it has died out.
  setTimeout(() => { try { fb.disconnect(); echo.disconnect(); out.disconnect(); } catch {} }, (delay + 2) * 1000);
}
