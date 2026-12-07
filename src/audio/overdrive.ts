/**
 * OVERDRIVE and Power Grid sound. Everything is synthesised with Web Audio (no sample files, no licensing, no
 * network). The class borrows the building blocks of AudioManager (tone, noiseBurst, bell) so there is one audio
 * graph, one master volume, one limiter and one set of user preferences.
 */
import type { AudioManager, TrackId } from './audio';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

/** E minor pentatonic across the five reels: the same family of notes for every overlay. */
const OVERLAY_NOTES = [64, 67, 69, 71, 74];
/** Pan for reel or reactor index 0..4. */
const panOf = (i: number) => (i - 2) * 0.32;

export class OverdriveAudio {
  private stops = new Set<() => void>();
  constructor(private a: AudioManager) {}

  /** Stops every loop this class started (reel whirr). Called when the mode changes or the game resets. */
  cancel() {
    this.stops.forEach((s) => s());
    this.stops.clear();
  }

  private ok() {
    return this.a.ok();
  }

  // ------------------------------------------------------------------------------------------------------
  // Activation and deactivation
  // ------------------------------------------------------------------------------------------------------
  /** Mechanical switch, then a power-up (on) or power-down (off). About 1.3 seconds. */
  switchMode(on: boolean) {
    if (!this.ok() || !this.a.guard('od-switch', 250)) return;
    const a = this.a;
    const t = a.now();
    // The switch itself: a heavy clack and a lighter latch.
    a.noiseBurst(t, 0.035, { freq: 260, q: 2.5, gain: 0.34 });
    a.tone(95, t, 0.1, { type: 'sine', gain: 0.4, glide: 55 });
    a.noiseBurst(t + 0.07, 0.02, { freq: 4200, q: 3, gain: 0.14, type: 'bandpass' });
    if (on) {
      // Power-up: a rising filtered saw, crackle, a deep impact, then an ascending electronic arpeggio.
      a.tone(70, t + 0.1, 0.62, { type: 'sawtooth', gain: 0.1, glide: 640, lp: 1500, a: 0.18 });
      a.tone(140.5, t + 0.1, 0.62, { type: 'square', gain: 0.04, glide: 1290, lp: 1200, a: 0.2 });
      a.noiseBurst(t + 0.1, 0.6, { freq: 600, sweepTo: 7000, q: 1.2, gain: 0.08, type: 'bandpass', a: 0.3 });
      for (let i = 0; i < 6; i++) a.noiseBurst(t + 0.2 + i * 0.09 + rnd(0, 0.04), 0.025, { freq: rnd(5000, 9000), type: 'highpass', gain: 0.07 });
      a.tone(62, t + 0.72, 0.9, { type: 'sine', gain: 0.5, glide: 33 });
      a.noiseBurst(t + 0.72, 0.18, { freq: 300, q: 0.8, gain: 0.16 });
      [57, 64, 69, 72, 76, 81].forEach((m, i) => {
        a.tone(mtof(m), t + 0.78 + i * 0.07, 0.34, { type: 'triangle', gain: 0.09 });
        a.tone(mtof(m + 12), t + 0.78 + i * 0.07, 0.2, { type: 'sine', gain: 0.03 });
      });
    } else {
      // Power-down: the same gestures falling away, with a soft clunk at the end.
      a.tone(700, t + 0.1, 0.7, { type: 'sawtooth', gain: 0.08, glide: 60, lp: 1100, a: 0.02 });
      a.noiseBurst(t + 0.1, 0.5, { freq: 5000, sweepTo: 250, q: 1, gain: 0.06, a: 0.05 });
      [81, 76, 69, 64, 57].forEach((m, i) => a.tone(mtof(m), t + 0.15 + i * 0.09, 0.3, { type: 'triangle', gain: 0.07 }));
      a.tone(80, t + 0.8, 0.25, { type: 'sine', gain: 0.3, glide: 40 });
    }
  }

  // ------------------------------------------------------------------------------------------------------
  // Reels
  // ------------------------------------------------------------------------------------------------------
  /** Continuous reel sound: soft electrical movement over a synthetic mechanical rotation. Returns a stop. */
  startReelLoop(): () => void {
    if (!this.ok()) return () => undefined;
    const a = this.a;
    const c = a.context!;
    const t = c.currentTime;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.085, t + 0.3);
    out.connect(a.sfxBus);
    // mechanical: a low square pulse train at a ratcheting 14 Hz, filtered
    const mech = c.createOscillator();
    mech.type = 'square';
    mech.frequency.value = 58;
    const mf = c.createBiquadFilter();
    mf.type = 'lowpass';
    mf.frequency.value = 260;
    const amp = c.createGain();
    amp.gain.value = 0.5;
    const lfo = c.createOscillator();
    lfo.frequency.value = 14;
    const lg = c.createGain();
    lg.gain.value = 0.5;
    lfo.connect(lg);
    lg.connect(amp.gain);
    mech.connect(mf);
    mf.connect(amp);
    amp.connect(out);
    // electrical: two detuned sines beating, and a band of hiss that sweeps slowly
    const e1 = c.createOscillator();
    const e2 = c.createOscillator();
    e1.frequency.value = 880;
    e2.frequency.value = 887;
    const eg = c.createGain();
    eg.gain.value = 0.05;
    e1.connect(eg);
    e2.connect(eg);
    eg.connect(out);
    const hiss = c.createBufferSource();
    hiss.buffer = a.noiseBuffer;
    hiss.loop = true;
    const hf = c.createBiquadFilter();
    hf.type = 'bandpass';
    hf.Q.value = 3;
    hf.frequency.value = 3200;
    const sweep = c.createOscillator();
    sweep.frequency.value = 0.7;
    const sg = c.createGain();
    sg.gain.value = 1400;
    sweep.connect(sg);
    sg.connect(hf.frequency);
    const hg = c.createGain();
    hg.gain.value = 0.25;
    hiss.connect(hf);
    hf.connect(hg);
    hg.connect(out);
    [mech, lfo, e1, e2, hiss, sweep].forEach((n) => n.start(t));
    let done = false;
    const stop = () => {
      if (done) return;
      done = true;
      this.stops.delete(stop);
      const n = c.currentTime;
      out.gain.cancelScheduledValues(n);
      out.gain.setTargetAtTime(0.0001, n, 0.07);
      [mech, lfo, e1, e2, hiss, sweep].forEach((x) => x.stop(n + 0.5));
    };
    this.stops.add(stop);
    return stop;
  }

  /** A reel stopping in OVERDRIVE: the usual thud, plus a short metallic latch that rises across the reels. */
  reelStop(i: number) {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    const pan = panOf(i);
    a.noiseBurst(t, 0.05, { freq: 1800 + i * 160, q: 2, gain: 0.4, pan });
    a.tone(120, t, 0.1, { type: 'sine', gain: 0.6, glide: 62, pan });
    a.tone(mtof(76 + i * 2), t + 0.005, 0.09, { type: 'square', gain: 0.1, lp: 5200, pan });
  }

  /** An overlay awarded to reel `i`: electrical discharge, metallic impact and a clear tone. */
  overlay(i: number) {
    if (!this.ok() || !this.a.guard(`od-overlay-${i}`, 120)) return;
    const a = this.a;
    const t = a.now();
    const pan = panOf(i);
    a.noiseBurst(t, 0.14, { freq: 9000, sweepTo: 1600, type: 'highpass', q: 0.7, gain: 0.2, pan });
    for (let k = 0; k < 3; k++) a.noiseBurst(t + 0.03 + k * 0.04, 0.015, { freq: rnd(3000, 8000), type: 'bandpass', q: 4, gain: 0.1, pan });
    // metallic impact: inharmonic partials
    const f = 330 + i * 28;
    [1, 2.4, 3.9, 5.7].forEach((m, k) => a.tone(f * m, t, 0.22 / (1 + k * 0.5), { type: 'sine', gain: 0.1 / (1 + k * 0.7), pan }));
    a.tone(110, t, 0.18, { type: 'sine', gain: 0.3, glide: 55, pan });
    // clear tone
    const n = OVERLAY_NOTES[i];
    a.tone(mtof(n), t + 0.05, 0.55, { type: 'triangle', gain: 0.13, pan });
    a.tone(mtof(n + 12), t + 0.05, 0.4, { type: 'sine', gain: 0.05, pan });
  }

  // ------------------------------------------------------------------------------------------------------
  // Power Grid
  // ------------------------------------------------------------------------------------------------------
  /** The entry sting: impact, surge, reactor start-up, then a harmonic fanfare. About 4.6 seconds. */
  gridEntry() {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    a.tone(58, t, 1.8, { type: 'sine', gain: 0.55, glide: 26 });
    a.noiseBurst(t, 0.3, { freq: 220, q: 0.7, gain: 0.3 });
    a.noiseBurst(t + 0.1, 1.3, { freq: 300, sweepTo: 9000, q: 0.8, gain: 0.14, a: 0.7 });
    a.tone(60, t + 0.2, 2.0, { type: 'sawtooth', gain: 0.07, glide: 480, lp: 1400, a: 0.9 });
    for (let k = 0; k < 14; k++) a.noiseBurst(t + 0.5 + k * 0.08 + rnd(0, 0.05), 0.02, { freq: rnd(4000, 9000), type: 'highpass', gain: 0.08 });
    // start-up: three rising whines
    [0, 0.45, 0.9].forEach((d, k) => a.tone(120 * (1 + k * 0.5), t + 1.0 + d, 0.6, { type: 'triangle', gain: 0.07, glide: 480 * (1 + k * 0.5), lp: 2400 }));
    // fanfare: A minor to a bright major lift (original progression)
    const prog: number[][] = [[57, 64, 69], [53, 60, 65, 69], [55, 62, 67, 71], [57, 64, 69, 73, 76]];
    prog.forEach((ch, i) => {
      const at = t + 2.5 + i * 0.5;
      const dur = i === 3 ? 1.9 : 0.55;
      ch.forEach((m) => {
        a.tone(mtof(m), at, dur, { type: 'sawtooth', gain: 0.036, lp: 2600, a: 0.04 });
        a.tone(mtof(m + 12), at, dur, { type: 'triangle', gain: 0.03, a: 0.04 });
      });
      a.tone(mtof(ch[0] - 24), at, dur, { type: 'sine', gain: 0.22 });
    });
    [88, 93, 97].forEach((m, k) => a.bell(mtof(m), t + 4.1 + k * 0.1, 0.05, undefined, 1.4));
  }

  /** A pulse starting: a charge-up whine and crackle. */
  pulseStart() {
    if (!this.ok() || !this.a.guard('pg-pulse', 300)) return;
    const a = this.a;
    const t = a.now();
    a.tone(180, t, 0.5, { type: 'sawtooth', gain: 0.08, glide: 1500, lp: 2200, a: 0.3 });
    a.tone(90, t, 0.5, { type: 'sine', gain: 0.25, glide: 200, a: 0.3 });
    for (let k = 0; k < 5; k++) a.noiseBurst(t + 0.12 + k * 0.07, 0.02, { freq: rnd(4000, 9000), type: 'highpass', gain: 0.07 });
  }

  /** Energy travelling to reactor `i`. */
  travel(i: number) {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    a.noiseBurst(t, 0.28, { freq: 800, sweepTo: 5000, q: 2, gain: 0.13, pan: panOf(i), a: 0.05 });
    a.tone(300 + i * 40, t, 0.28, { type: 'sine', gain: 0.1, glide: 1200 + i * 120, pan: panOf(i) });
  }

  /** Charge segment `k` (1 to 5) filling in reactor `i`: the pitch climbs with the charge. */
  segment(k: number, i: number) {
    if (!this.ok() || !this.a.guard(`pg-seg-${i}-${k}`, 60)) return;
    const a = this.a;
    const t = a.now();
    const note = [60, 64, 67, 71, 76][Math.min(4, Math.max(0, k - 1))];
    a.tone(mtof(note), t, 0.32, { type: 'triangle', gain: 0.2, pan: panOf(i) });
    a.tone(mtof(note + 12), t, 0.18, { type: 'sine', gain: 0.08, pan: panOf(i) });
    a.noiseBurst(t, 0.03, { freq: 3500, q: 2, gain: 0.1, pan: panOf(i) });
    a.tone(80 + k * 6, t, 0.12, { type: 'sine', gain: 0.32, glide: 50, pan: panOf(i) });
  }

  /** A cash award appearing. `tier` 0 (small) to 2 (large). */
  cash(tier: number, i: number) {
    if (!this.ok() || !this.a.guard(`pg-cash-${i}`, 80)) return;
    const a = this.a;
    const t = a.now();
    const pan = panOf(i);
    const base = [1318.5, 1568, 1976][Math.min(2, tier)];
    a.bell(base, t, 0.11, undefined, 0.7);
    a.bell(base * 1.5, t + 0.07, 0.08, undefined, 0.7);
    for (let k = 0; k < 3 + tier * 3; k++) a.tone(rnd(2400, 3600), t + 0.1 + k * 0.045, 0.14, { type: 'sine', gain: 0.045, pan });
    a.noiseBurst(t, 0.015, { freq: 7000, type: 'highpass', gain: 0.05, pan });
  }

  /** A multiplier appearing: a rising, slightly detuned swoop with a metal ring. */
  mult(i: number) {
    if (!this.ok() || !this.a.guard(`pg-mult-${i}`, 80)) return;
    const a = this.a;
    const t = a.now();
    const pan = panOf(i);
    a.tone(220, t, 0.5, { type: 'sawtooth', gain: 0.07, glide: 880, lp: 2400, a: 0.1, pan });
    a.tone(223, t, 0.5, { type: 'square', gain: 0.03, glide: 890, lp: 2000, a: 0.1, pan });
    [1, 2.76, 5.4].forEach((m, k) => a.tone(659 * m, t + 0.3, 0.7 / (1 + k), { type: 'sine', gain: 0.07 / (1 + k), pan }));
  }

  /** A reactor reaching full charge. */
  full(i: number) {
    if (!this.ok() || !this.a.guard(`pg-full-${i}`, 150)) return;
    const a = this.a;
    const t = a.now();
    const pan = panOf(i);
    [57, 64, 69, 73].forEach((m, k) => {
      a.tone(mtof(m), t, 0.9, { type: 'sawtooth', gain: 0.035, lp: 2400, a: 0.03, pan });
      a.tone(mtof(m + 12), t + k * 0.06, 0.6, { type: 'triangle', gain: 0.05, pan });
    });
    a.tone(70, t, 0.6, { type: 'sine', gain: 0.35, glide: 36, pan });
    a.noiseBurst(t, 0.4, { freq: 1200, sweepTo: 8000, q: 0.9, gain: 0.1, type: 'bandpass', a: 0.1, pan });
  }

  /** The reactor collar locking shut. */
  lock(i: number) {
    if (!this.ok() || !this.a.guard(`pg-lock-${i}`, 150)) return;
    const a = this.a;
    const t = a.now() + 0.12;
    const pan = panOf(i);
    a.tone(68, t, 0.25, { type: 'square', gain: 0.12, lp: 300, glide: 40, pan });
    a.noiseBurst(t, 0.04, { freq: 900, q: 2, gain: 0.3, pan });
    a.noiseBurst(t + 0.09, 0.02, { freq: 3800, q: 5, gain: 0.16, pan });
    [1, 2.9, 4.7].forEach((m, k) => a.tone(520 * m, t + 0.09, 0.5 / (1 + k), { type: 'sine', gain: 0.05 / (1 + k), pan }));
  }

  /** All five reactors full: the full-grid completion fanfare. About 4 seconds. */
  allFull() {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    a.tone(52, t, 1.6, { type: 'sine', gain: 0.55, glide: 28 });
    a.noiseBurst(t, 1.0, { freq: 300, sweepTo: 10000, q: 0.7, gain: 0.14, a: 0.6 });
    const prog: number[][] = [[60, 67, 72, 76], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84, 88]];
    prog.forEach((ch, i) => {
      const at = t + 0.7 + i * 0.4;
      const dur = i === 3 ? 2.2 : 0.45;
      ch.forEach((m) => {
        a.tone(mtof(m), at, dur, { type: 'sawtooth', gain: 0.036, lp: 3200, a: 0.02 });
        a.tone(mtof(m + 12), at, dur, { type: 'triangle', gain: 0.035, a: 0.02 });
      });
      a.tone(mtof(ch[0] - 24), at, dur, { type: 'sine', gain: 0.22 });
    });
    for (let k = 0; k < 16; k++) a.bell(mtof(pick([84, 88, 91, 96])), t + 2.3 + k * 0.1, 0.05, undefined, 1.2);
    a.coins(30, 2.5);
  }

  /** The result being worked out: a quickening digital tick. */
  calculating() {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    for (let k = 0; k < 14; k++) {
      const at = t + k * (0.11 - k * 0.003);
      a.tone(900 + k * 70, at, 0.035, { type: 'square', gain: 0.03, lp: 4000 });
    }
    a.tone(300, t, 1.2, { type: 'sine', gain: 0.1, glide: 900, a: 0.5 });
  }

  /** Collecting the prize. */
  collect() {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    [72, 76, 79, 84].forEach((m, k) => a.bell(mtof(m), t + k * 0.08, 0.09, undefined, 1.0));
    a.coins(14, 1.1);
  }

  /**
   * The result sound. `celebrate` is for a return above the total stake only. `neutral` is a calm, finished
   * sound for a return that is some money back but not a win. `none` is a quiet power-down. No celebration is
   * ever played for a result that is a net loss.
   */
  result(kind: 'celebrate' | 'neutral' | 'none') {
    if (!this.ok()) return;
    const a = this.a;
    const t = a.now();
    if (kind === 'celebrate') {
      [67, 72, 76, 79, 84].forEach((m, k) => a.bell(mtof(m), t + k * 0.09, 0.1, undefined, 1.2));
      a.tone(65, t, 0.9, { type: 'sine', gain: 0.35, glide: 40 });
    } else if (kind === 'neutral') {
      [64, 60, 57].forEach((m, k) => a.tone(mtof(m), t + k * 0.16, 0.5, { type: 'triangle', gain: 0.09 }));
      a.tone(mtof(45), t, 0.8, { type: 'sine', gain: 0.18 });
    } else {
      a.tone(300, t, 0.7, { type: 'sawtooth', gain: 0.05, glide: 70, lp: 900, a: 0.02 });
      a.tone(70, t + 0.3, 0.4, { type: 'sine', gain: 0.2, glide: 40 });
    }
  }

  /** A pulse that charged nothing. Deliberately dull. */
  dead() {
    if (!this.ok() || !this.a.guard('pg-dead', 200)) return;
    const t = this.a.now();
    this.a.tone(180, t, 0.2, { type: 'triangle', gain: 0.06, glide: 90 });
  }
}

// ---------------------------------------------------------------------------------------------------------
// Soundtracks: written as music for the existing bar scheduler, so they loop without a seam. Both are
// original. Chords, rhythms and every note are defined here.
// ---------------------------------------------------------------------------------------------------------
const OD_BPM = 92;
const GRID_BPM = 104;
export const overdriveBarLength = (track: TrackId) => (60 / (track === 'grid' ? GRID_BPM : OD_BPM)) * 4;

const OD_CHORDS = [
  { root: 33, tones: [57, 60, 64], mel: [76, 72, 69, 67] }, // A minor
  { root: 29, tones: [53, 57, 60], mel: [77, 72, 69, 65] }, // F
  { root: 36, tones: [55, 60, 64], mel: [79, 76, 72, 67] }, // C
  { root: 31, tones: [55, 59, 62], mel: [74, 71, 67, 62] }, // G
];
const GRID_CHORDS = [
  { root: 26, tones: [50, 53, 57, 60] }, // D minor
  { root: 22, tones: [46, 50, 53, 58] }, // B flat
  { root: 29, tones: [53, 57, 60, 65] }, // F
  { root: 28, tones: [52, 55, 59, 62] }, // E minor (a darker turn before the loop)
];

export function scheduleOverdriveBar(a: AudioManager, track: 'overdrive' | 'grid', bar: number, t: number, dest: AudioNode) {
  if (track === 'overdrive') return odBar(a, bar, t, dest);
  return gridBar(a, bar, t, dest);
}

function odBar(a: AudioManager, bar: number, t: number, dest: AudioNode) {
  const spb = 60 / OD_BPM;
  const len = spb * 4;
  const ch = OD_CHORDS[bar % 4];
  // pad: detuned saws under a low-pass filter, overlapping into the next bar so there is no gap
  ch.tones.forEach((m) => {
    a.tone(mtof(m - 12), t, len + 0.7, { type: 'sawtooth', gain: 0.02, lp: 520 + (bar % 4) * 90, a: 0.7, dest, detune: -7 });
    a.tone(mtof(m - 12), t, len + 0.7, { type: 'sawtooth', gain: 0.02, lp: 520 + (bar % 4) * 90, a: 0.7, dest, detune: 7 });
  });
  // sub bass: one long note, and a quiet pulse on 1, the and of 2, and 4
  a.tone(mtof(ch.root), t, len * 0.97, { type: 'sine', gain: 0.17, dest, a: 0.05 });
  [0, 1.5, 3].forEach((b) => a.tone(mtof(ch.root + 12), t + b * spb, spb * 0.4, { type: 'triangle', gain: 0.06, lp: 500, dest }));
  // strings: a slow chord every second bar, low-passed so they sit behind the rhythm
  if (bar % 2 === 0) {
    ch.tones.forEach((m) => {
      a.tone(mtof(m + 12), t, len * 2 + 0.6, { type: 'sawtooth', gain: 0.012, lp: 1700, a: 1.2, dest, detune: 5 });
      a.tone(mtof(m + 12), t, len * 2 + 0.6, { type: 'sawtooth', gain: 0.012, lp: 1700, a: 1.2, dest, detune: -5 });
    });
  }
  // horn: a single long phrase note every fourth bar
  if (bar % 4 === 2) {
    const m = ch.mel[bar % 4];
    a.tone(mtof(m - 12), t + spb, spb * 3, { type: 'sawtooth', gain: 0.03, lp: 1100, a: 0.25, dest });
    a.tone(mtof(m - 12), t + spb, spb * 3, { type: 'triangle', gain: 0.04, a: 0.25, dest });
  }
  // rhythm: soft kick on 1 and 3, closed hats on the off-beats, a muted tick on the last sixteenth
  [0, 2].forEach((b) => a.kick(t + b * spb, 0.2, dest));
  for (let k = 0; k < 8; k++) if (k % 2) a.hat(t + k * spb * 0.5, 0.028, dest);
  a.noiseBurst(t + 3.75 * spb, 0.03, { freq: 2600, q: 3, gain: 0.03, dest });
  // metallic accents, sparse
  if (Math.random() < 0.7) {
    const m = pick(ch.mel);
    a.bell(mtof(m + 12), t + pick([0.5, 1.5, 2.5, 3.5]) * spb, 0.025, dest, 2.4);
  }
  // atmosphere: faint electrical crackle and a slow breath of noise every fourth bar
  const crackles = 2 + Math.floor(Math.random() * 3);
  for (let k = 0; k < crackles; k++) a.noiseBurst(t + rnd(0, len), 0.025, { freq: rnd(5500, 9000), type: 'highpass', gain: 0.018, dest });
  if (bar % 4 === 0) a.noiseBurst(t, len * 2, { freq: 500, sweepTo: 1600, q: 0.7, gain: 0.02, a: len, dest });
}

function gridBar(a: AudioManager, bar: number, t: number, dest: AudioNode) {
  const spb = 60 / GRID_BPM;
  const len = spb * 4;
  const ch = GRID_CHORDS[bar % 4];
  // deep resonant bass: sine under a short filtered saw, on a driving but restrained eighth pattern
  const pattern = [1, 0, 0, 1, 0, 1, 0, 0];
  pattern.forEach((on, k) => {
    if (!on) return;
    const at = t + k * spb * 0.5;
    a.tone(mtof(ch.root), at, spb * 0.55, { type: 'sine', gain: 0.24, dest, glide: mtof(ch.root) * 0.97 });
    a.tone(mtof(ch.root + 12), at, spb * 0.4, { type: 'sawtooth', gain: 0.04, lp: 300, dest });
  });
  a.tone(mtof(ch.root - 12 + 12), t, len * 0.98, { type: 'sine', gain: 0.1, dest, a: 0.1 });
  // pad
  ch.tones.forEach((m) => a.tone(mtof(m), t, len + 0.5, { type: 'sawtooth', gain: 0.014, lp: 700, a: 0.9, dest, detune: 6 }));
  // controlled percussion: kick on 1 and the and of 2, metallic clank on 2 and 4, a tom to close every 4th bar
  a.kick(t, 0.26, dest);
  a.kick(t + 2.5 * spb, 0.2, dest);
  [1, 3].forEach((b) => {
    a.noiseBurst(t + b * spb, 0.09, { freq: 2300, q: 7, gain: 0.07, dest });
    a.tone(1480, t + b * spb, 0.16, { type: 'square', gain: 0.012, lp: 3000, dest });
  });
  for (let k = 0; k < 8; k++) a.hat(t + k * spb * 0.5 + spb * 0.25, 0.018, dest);
  if (bar % 4 === 3) [3, 3.5].forEach((b, k) => a.tone(160 - k * 30, t + b * spb, 0.2, { type: 'sine', gain: 0.18, glide: 70, dest }));
  // metallic resonance: a long ringing partial pair at the top of each chord
  a.bell(mtof(ch.tones[2] + 24), t, 0.03, dest, 3.2);
  // cinematic electronic arpeggio, sixteenths, low in the mix
  for (let k = 0; k < 16; k++) {
    if (k % 4 === 3) continue;
    const m = ch.tones[(k * 3 + (bar % 2)) % ch.tones.length] + 12;
    a.tone(mtof(m), t + k * spb * 0.25, spb * 0.22, { type: 'square', gain: 0.012, lp: 1500, dest });
  }
  // crackle
  for (let k = 0; k < 3; k++) a.noiseBurst(t + rnd(0, len), 0.03, { freq: rnd(5000, 9000), type: 'highpass', gain: 0.02, dest });
}
