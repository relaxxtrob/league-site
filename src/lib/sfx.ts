"use client";
// Tiny synthesized sound effects for the Tale of the Tape intro. Off unless the visitor turns them on.
// Browsers only allow sound after a tap or click, so the context is created/resumed on a user gesture.

const KEY = "tott-sound";
let ctx: AudioContext | null = null;
let unlockBound = false;

export const soundOn = () => typeof window !== "undefined" && localStorage.getItem(KEY) !== "off";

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

/**
 * The VS impact: a rising swoosh into a punchy hit, with a sharp crack, a crunchy mid,
 * a short metallic "shing" sparkle and a sub tail, all through a compressor so it lands hard.
 * `at` is when the hit lands (seconds from now); the riser starts just before it.
 */
export function bigHit(at = 0, vol = 0.9) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + at;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  comp.attack.value = 0.002;
  comp.release.value = 0.2;
  const master = c.createGain();
  master.gain.value = vol;
  comp.connect(master).connect(c.destination);

  // Riser (reverse swoosh) leading into the hit
  const rs = Math.max(c.currentTime, t - 0.35);
  if (t - rs > 0.1) {
    const n = noise(c, t - rs + 0.02);
    const hp = c.createBiquadFilter();
    hp.type = "bandpass";
    hp.Q.value = 0.8;
    hp.frequency.setValueAtTime(500, rs);
    hp.frequency.exponentialRampToValueAtTime(6000, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, rs);
    g.gain.exponentialRampToValueAtTime(0.35, t - 0.01);
    g.gain.linearRampToValueAtTime(0, t);
    n.connect(hp).connect(g).connect(comp);
    n.start(rs);
  }

  // Crack: a very short bright transient
  const cr = noise(c, 0.02);
  const crf = c.createBiquadFilter();
  crf.type = "highpass";
  crf.frequency.value = 2500;
  const crg = c.createGain();
  crg.gain.setValueAtTime(1, t);
  crg.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
  cr.connect(crf).connect(crg).connect(comp);
  cr.start(t);

  // Body: pitched-down punch
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
  const og = c.createGain();
  og.gain.setValueAtTime(1.2, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(og).connect(comp);
  o.start(t);
  o.stop(t + 0.36);

  // Crunch: distorted mid noise
  const cn = noise(c, 0.12);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 900;
  bp.Q.value = 0.9;
  const ws = c.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) curve[i] = Math.tanh(6 * (i / 128 - 1));
  ws.curve = curve;
  const cg = c.createGain();
  cg.gain.setValueAtTime(0.7, t);
  cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  cn.connect(bp).connect(ws).connect(cg).connect(comp);
  cn.start(t);

  // Shing: inharmonic metallic sparkle
  for (const [f, v] of [[1318, 0.08], [1997, 0.06], [2951, 0.05], [4127, 0.035]] as const) {
    const s = c.createOscillator();
    s.type = "sine";
    s.frequency.value = f;
    const sg = c.createGain();
    sg.gain.setValueAtTime(v, t + 0.005);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    s.connect(sg).connect(comp);
    s.start(t);
    s.stop(t + 0.82);
  }

  // Sub tail
  const sub = c.createOscillator();
  sub.frequency.value = 52;
  const subg = c.createGain();
  subg.gain.setValueAtTime(0.5, t + 0.03);
  subg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  sub.connect(subg).connect(comp);
  sub.start(t);
  sub.stop(t + 0.56);
}
