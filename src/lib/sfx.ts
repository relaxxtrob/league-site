"use client";
// Tiny synthesized sound effects for the Tale of the Tape intro. Off unless the visitor turns them on.
// Browsers only allow sound after a tap or click, so the context is created/resumed on a user gesture.

const KEY = "tott-sound";
let ctx: AudioContext | null = null;
let unlockBound = false;
let wantMusic = false;
/** Pages that have background music call this; music starts as soon as audio is allowed. */
export function enableMusic(on: boolean) {
  wantMusic = on;
  if (!on) return stopMusic();
  const c = getCtx();
  if (soundOn() && c) c.resume().then(() => { if (wantMusic && soundOn()) startMusic(); }).catch(() => {});
}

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
    const go = () => getCtx()?.resume().then(() => { if (soundOn() && wantMusic) startMusic(); }).catch(() => {});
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

/** Announcer voice using the browser's built-in speech. */
export function announce(text: string, delay = 0) {
  if (!soundOn() || typeof speechSynthesis === "undefined") return;
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 0.55;
    u.volume = 1;
    const voices = speechSynthesis.getVoices();
    const pick = voices.find((v) => /en[-_]US/i.test(v.lang) && /male|david|guy|daniel|fred|alex/i.test(v.name)) ?? voices.find((v) => /^en/i.test(v.lang));
    if (pick) u.voice = pick;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }, delay * 1000);
}

// ---------------------------------------------------------------------------
// Background battle music: an original 4-bar loop in E minor at 150 BPM,
// synthesized live (drums, driving bass, square-wave lead). Plays quietly.
// ---------------------------------------------------------------------------
const BPM = 150;
const STEP = 60 / BPM / 4; // 16th note
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
// Chords per bar (root midi notes): Em, C, D, B
const ROOTS = [40, 36, 38, 35];
// Lead: 16 steps per bar, midi or 0 = rest. Original motif.
const LEAD: number[][] = [
  [64, 0, 67, 0, 71, 0, 67, 71, 76, 0, 74, 0, 71, 0, 67, 0],
  [64, 0, 67, 0, 72, 0, 71, 67, 64, 0, 67, 0, 72, 0, 74, 0],
  [74, 0, 72, 0, 71, 0, 69, 71, 74, 0, 78, 0, 76, 0, 74, 0],
  [71, 0, 75, 0, 78, 0, 75, 78, 83, 0, 81, 0, 78, 0, 75, 0],
];
let musicTimer: number | null = null;
let musicGain: GainNode | null = null;
let nextTime = 0;
let step = 0;

function tone(c: AudioContext, dest: AudioNode, type: OscillatorType, f: number, t: number, len: number, vol: number, cutoff?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = f;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  if (cutoff) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    o.connect(lp).connect(g).connect(dest);
  } else o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + len + 0.02);
}

function drum(c: AudioContext, dest: AudioNode, kind: "kick" | "snare" | "hat", t: number) {
  if (kind === "kick") {
    const o = c.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.2);
    return;
  }
  const n = noise(c, kind === "snare" ? 0.16 : 0.04);
  const f = c.createBiquadFilter();
  f.type = kind === "snare" ? "bandpass" : "highpass";
  f.frequency.value = kind === "snare" ? 1800 : 7000;
  const g = c.createGain();
  g.gain.setValueAtTime(kind === "snare" ? 0.5 : 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "snare" ? 0.15 : 0.04));
  n.connect(f).connect(g).connect(dest);
  n.start(t);
}

function scheduleStep(c: AudioContext, dest: AudioNode, s: number, t: number) {
  const bar = Math.floor(s / 16) % 4;
  const i = s % 16;
  const root = ROOTS[bar];
  if (i % 4 === 0 || i === 10) drum(c, dest, "kick", t);
  if (i === 4 || i === 12) drum(c, dest, "snare", t);
  if (i % 2 === 0) drum(c, dest, "hat", t);
  if (i % 2 === 0) tone(c, dest, "sawtooth", hz(root + (i === 6 || i === 14 ? 12 : 0)), t, STEP * 1.8, 0.28, 700);
  const n = LEAD[bar][i];
  if (n) tone(c, dest, "square", hz(n), t, STEP * 1.9, 0.09, 3200);
  if (i === 0) for (const iv of [0, 7, 12]) tone(c, dest, "sawtooth", hz(root + 24 + iv), t, STEP * 15, 0.035, 1500);
}

export function musicPlaying() {
  return musicTimer !== null;
}

export function startMusic() {
  const c = ready();
  if (!c || musicTimer !== null) return;
  musicGain = c.createGain();
  musicGain.gain.setValueAtTime(0.0001, c.currentTime);
  musicGain.gain.exponentialRampToValueAtTime(0.13, c.currentTime + 1.5);
  musicGain.connect(c.destination);
  nextTime = c.currentTime + 0.1;
  step = 0;
  const g = musicGain;
  musicTimer = window.setInterval(() => {
    while (nextTime < c.currentTime + 0.15) {
      scheduleStep(c, g, step, nextTime);
      nextTime += STEP;
      step++;
    }
  }, 25);
}

export function stopMusic() {
  if (musicTimer !== null) clearInterval(musicTimer);
  musicTimer = null;
  const c = ctx;
  const g = musicGain;
  musicGain = null;
  if (c && g) {
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.4);
    setTimeout(() => g.disconnect(), 600);
  }
}

/** Briefly lowers the music so an intro hit or the announcer cuts through. */
export function duck(seconds = 2.2) {
  const c = ctx;
  const g = musicGain;
  if (!c || !g) return;
  const t = c.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
  g.gain.linearRampToValueAtTime(0.04, t + 0.1);
  g.gain.linearRampToValueAtTime(0.13, t + seconds);
}
