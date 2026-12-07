/**
 * Procedural audio. Everything is synthesised with the Web Audio API, so there are no sound files to license.
 * The context is only created after the first user gesture (browser autoplay rules).
 */
import { OverdriveAudio, overdriveBarLength, scheduleOverdriveBar } from './overdrive';

export type TrackId = 'lounge' | 'free' | 'board' | 'overdrive' | 'grid' | 'none';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

interface Settings {
  master: number;
  music: boolean;
  sfx: boolean;
  muted: boolean;
  /** Separate music and effects levels, 0 to 1. The on/off switches above are kept as they were. */
  musicVolume: number;
  sfxVolume: number;
}

export class AudioManager {
  private ctx: BaseAudioContext | null = null;
  private master!: GainNode;
  private musicGain!: GainNode;
  private sfxGain!: GainNode;
  /** Every sound effect is routed through this bus so that scheduled effects can be silenced as a group. */
  private eventBus!: GainNode;
  private noise!: AudioBuffer;
  private comp!: DynamicsCompressorNode;
  private limiter!: DynamicsCompressorNode;
  /** True for a throw-away instance that renders into an OfflineAudioContext (used for audio checks). */
  private offline = false;
  private timeouts = new Set<number>();
  private lastPlayed = new Map<string, number>();
  private visibilityBound = false;
  /** OVERDRIVE and Power Grid sounds and music. */
  readonly od = new OverdriveAudio(this);
  settings: Settings = { master: 0.7, music: true, sfx: true, muted: false, musicVolume: 1, sfxVolume: 1 };
  private track: TrackId = 'none';
  private timer: number | null = null;
  private nextBar = 0;
  private bar = 0;
  private trackGain: GainNode | null = null;
  private fading = new Set<GainNode>();
  private loopNodes: { stop: () => void } | null = null;
  readonly listeners = new Set<() => void>();

  get ready() {
    return !!this.ctx;
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  async unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.build(new AC({ latencyHint: 'interactive' }));
      if (!this.visibilityBound) {
        this.visibilityBound = true;
        // The context is suspended while the tab is hidden, and any effects still waiting to be heard are dropped.
        document.addEventListener('visibilitychange', () => {
          if (!this.ctx || this.offline) return;
          const c = this.ctx as AudioContext;
          if (document.hidden) {
            this.cancelScheduled();
            void c.suspend();
          } else void c.resume();
        });
      }
    }
    if (!this.offline && this.ctx!.state !== 'running') await (this.ctx as AudioContext).resume();
  }

  /** Builds the node graph: effects bus and music bus into master, then a compressor and a hard limiter. */
  private build(c: BaseAudioContext) {
    this.ctx = c;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 5;
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.12;
    this.master = c.createGain();
    this.musicGain = c.createGain();
    this.sfxGain = c.createGain();
    this.eventBus = c.createGain();
    this.eventBus.connect(this.sfxGain);
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(this.comp);
    this.comp.connect(this.limiter);
    this.limiter.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applySettings();
  }

  /** A throw-away manager that renders into an OfflineAudioContext. Used to measure levels without a speaker. */
  static offlineInstance(seconds: number, sampleRate = 44100): { mgr: AudioManager; ctx: OfflineAudioContext } {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
    const mgr = new AudioManager();
    mgr.offline = true;
    mgr.build(ctx);
    return { mgr, ctx };
  }

  /** Renders a soundtrack's first `bars` bars offline. Returns the samples of the left channel. */
  async renderTrack(track: TrackId, bars: number): Promise<Float32Array> {
    const spb = this.barLength(track);
    const { mgr, ctx } = AudioManager.offlineInstance(bars * spb + 2);
    const g = ctx.createGain();
    g.connect(mgr.musicGain);
    for (let b = 0; b < bars; b++) mgr.scheduleBar(track, b, 0.05 + b * spb, g);
    return (await ctx.startRendering()).getChannelData(0);
  }

  /** Renders one sound effect offline. `play` receives a manager that is ready to make sound at time 0. */
  static async renderEffect(seconds: number, play: (m: AudioManager) => void): Promise<Float32Array> {
    const { mgr, ctx } = AudioManager.offlineInstance(seconds);
    play(mgr);
    return (await ctx.startRendering()).getChannelData(0);
  }

  /** Silences every sound effect that has been scheduled but not yet heard, and drops pending timers. */
  cancelScheduled() {
    this.timeouts.forEach((t) => window.clearTimeout(t));
    this.timeouts.clear();
    this.od.cancel();
    if (!this.ctx) return;
    const old = this.eventBus;
    const t = this.ctx.currentTime;
    old.gain.cancelScheduledValues(t);
    old.gain.setTargetAtTime(0, t, 0.02);
    window.setTimeout(() => old.disconnect(), 200);
    this.eventBus = this.ctx.createGain();
    this.eventBus.connect(this.sfxGain);
  }

  /** A timeout that is dropped by cancelScheduled(), so a reset cannot leave sounds queued. */
  after(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      this.timeouts.delete(id);
      fn();
    }, ms);
    this.timeouts.add(id);
    return id;
  }

  /** Returns false when `key` already played less than `gapMs` ago, so rapid repeats cannot pile up. */
  guard(key: string, gapMs: number): boolean {
    const now = performance.now();
    const last = this.lastPlayed.get(key);
    if (last !== undefined && now - last < gapMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private applySettings() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.master;
    this.master.gain.setTargetAtTime(m, t, 0.03);
    this.musicGain.gain.setTargetAtTime(this.settings.music ? 0.55 * this.settings.musicVolume : 0, t, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx ? this.settings.sfxVolume : 0, t, 0.03);
    this.listeners.forEach((l) => l());
  }
  setMaster(v: number) {
    this.settings.master = v;
    this.applySettings();
  }
  setMusicVolume(v: number) {
    this.settings.musicVolume = Math.max(0, Math.min(1, v));
    this.applySettings();
  }
  setSfxVolume(v: number) {
    this.settings.sfxVolume = Math.max(0, Math.min(1, v));
    this.applySettings();
  }
  setMusic(on: boolean) {
    this.settings.music = on;
    this.applySettings();
  }
  setSfx(on: boolean) {
    this.settings.sfx = on;
    this.applySettings();
  }
  setMuted(m: boolean) {
    this.settings.muted = m;
    this.applySettings();
  }

  // ------------------------------------------------------------------------------------------------------
  // Building blocks
  // ------------------------------------------------------------------------------------------------------
  env(g: GainNode, t: number, a: number, peak: number, d: number, sustain = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d);
  }

  tone(freq: number, t: number, dur: number, o: { type?: OscillatorType; gain?: number; a?: number; dest?: AudioNode; glide?: number; detune?: number; lp?: number; pan?: number } = {}) {
    const c = this.ctx!;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.glide), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    this.env(g, t, o.a ?? 0.004, o.gain ?? 0.2, dur);
    let node: AudioNode = osc;
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(this.panned(o.dest ?? this.eventBus, o.pan));
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** Optionally places a sound in the stereo field. Returns the node to connect to. */
  private panned(dest: AudioNode, pan?: number): AudioNode {
    if (!pan || !this.ctx || !('createStereoPanner' in this.ctx)) return dest;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(dest);
    return p;
  }

  noiseBurst(t: number, dur: number, o: { gain?: number; type?: BiquadFilterType; freq?: number; q?: number; sweepTo?: number; dest?: AudioNode; a?: number; pan?: number } = {}) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.frequency.setValueAtTime(o.freq ?? 2000, t);
    if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, t + dur);
    f.Q.value = o.q ?? 1;
    const g = c.createGain();
    this.env(g, t, o.a ?? 0.003, o.gain ?? 0.2, dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.panned(o.dest ?? this.eventBus, o.pan));
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  bell(freq: number, t: number, gain = 0.12, dest?: AudioNode, dur = 1.1) {
    [1, 2.76, 5.4].forEach((m, i) => this.tone(freq * m, t, dur / (1 + i * 0.9), { gain: gain / (1 + i * 1.6), dest }));
  }

  epiano(freq: number, t: number, dur: number, gain: number, dest: AudioNode) {
    const c = this.ctx!;
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const mg = c.createGain();
    const g = c.createGain();
    car.type = 'sine';
    mod.type = 'sine';
    car.frequency.value = freq;
    mod.frequency.value = freq * 2;
    mg.gain.setValueAtTime(freq * 1.6, t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur * 0.6);
    mod.connect(mg);
    mg.connect(car.frequency);
    this.env(g, t, 0.006, gain, dur);
    car.connect(g);
    g.connect(dest);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.05);
    mod.stop(t + dur + 0.05);
  }

  // ------------------------------------------------------------------------------------------------------
  // Sound effects
  // ------------------------------------------------------------------------------------------------------
  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }
  ok() {
    return !!this.ctx && (this.offline || this.ctx.state === 'running');
  }
  get context(): BaseAudioContext | null {
    return this.ctx;
  }
  get sfxBus(): AudioNode {
    return this.eventBus;
  }
  get noiseBuffer(): AudioBuffer {
    return this.noise;
  }
  get musicBus(): AudioNode {
    return this.musicGain;
  }

  click() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(1500, t, 0.05, { type: 'triangle', gain: 0.1, glide: 900 });
    this.noiseBurst(t, 0.02, { freq: 5000, gain: 0.05, type: 'highpass' });
  }
  toggle(on: boolean) {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(on ? 700 : 500, t, 0.06, { type: 'triangle', gain: 0.1 });
    this.tone(on ? 1050 : 380, t + 0.05, 0.08, { type: 'triangle', gain: 0.1 });
  }
  error() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(180, t, 0.16, { type: 'square', gain: 0.07, lp: 900 });
    this.tone(140, t + 0.14, 0.22, { type: 'square', gain: 0.07, lp: 900 });
  }

  spinStart() {
    if (!this.ok()) return;
    const t = this.now();
    this.noiseBurst(t, 0.5, { freq: 300, sweepTo: 3200, gain: 0.16, q: 0.8, a: 0.12 });
    this.tone(90, t, 0.35, { type: 'sawtooth', gain: 0.08, glide: 220, lp: 500 });
    this.click();
  }

  /** Continuous mechanical whirr while the reels turn. Returns a stop function. */
  startReelLoop(): () => void {
    if (!this.ok()) return () => undefined;
    const c = this.ctx!;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 1.4;
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 17;
    lg.gain.value = 260;
    lfo.connect(lg);
    lg.connect(f.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.25);
    const hum = c.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 55;
    const hg = c.createGain();
    hg.gain.value = 0.025;
    const hf = c.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 220;
    hum.connect(hf);
    hf.connect(hg);
    hg.connect(g);
    src.connect(f);
    f.connect(g);
    g.connect(this.eventBus);
    src.start(t);
    lfo.start(t);
    hum.start(t);
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      const n = c.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setTargetAtTime(0.0001, n, 0.08);
      src.stop(n + 0.5);
      lfo.stop(n + 0.5);
      hum.stop(n + 0.5);
    };
    this.loopNodes = { stop };
    return stop;
  }
  /** Lower the whirr as reels stop. */
  duckReelLoop(frac: number) {
    void frac;
  }

  reelStop(i: number) {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(150 - i * 4, t, 0.16, { type: 'sine', gain: 0.32, glide: 52 });
    this.noiseBurst(t, 0.05, { freq: 1200 + i * 150, gain: 0.16, q: 0.9 });
    this.tone(2100 + i * 90, t, 0.03, { type: 'square', gain: 0.03, lp: 5000 });
  }

  anticipation(i: number) {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(330 * (1 + i * 0.12), t, 1.0, { type: 'sawtooth', gain: 0.05, glide: 700 * (1 + i * 0.12), lp: 1800, a: 0.2 });
    this.noiseBurst(t, 0.9, { freq: 1500, sweepTo: 6000, gain: 0.05, type: 'highpass', a: 0.3 });
  }

  symbolWin(tier: number) {
    if (!this.ok()) return;
    const t = this.now();
    const base = [523.25, 587.33, 659.25, 783.99, 880][Math.min(4, tier)];
    [1, 1.25, 1.5, 2].forEach((m, i) => this.bell(base * m, t + i * 0.07, 0.12));
  }

  win(tier: 'small' | 'good' | 'big' | 'mega' | 'epic') {
    if (!this.ok()) return;
    const t = this.now();
    const root = 261.63;
    const scale = [1, 1.25, 1.5, 2, 2.5, 3];
    const n = { small: 3, good: 4, big: 5, mega: 6, epic: 6 }[tier];
    for (let i = 0; i < n; i++) this.bell(root * 2 * scale[i], t + i * 0.09, 0.14);
    this.coins(tier === 'small' ? 4 : tier === 'good' ? 8 : tier === 'big' ? 16 : 28, tier === 'small' ? 0.5 : 1.6);
    if (tier === 'big' || tier === 'mega' || tier === 'epic') this.fanfare(tier === 'big' ? 0 : 1);
  }

  fanfare(strength = 0) {
    if (!this.ok()) return;
    const t = this.now();
    const chords = [[261.63, 329.63, 392], [349.23, 440, 523.25], [392, 493.88, 587.33], [523.25, 659.25, 783.99, 1046.5]];
    chords.forEach((ch, i) => ch.forEach((f) => {
      this.tone(f, t + i * 0.2, i === 3 ? 1.6 : 0.3, { type: 'sawtooth', gain: 0.045 + strength * 0.015, lp: 2400, a: 0.02 });
      this.tone(f * 2, t + i * 0.2, i === 3 ? 1.6 : 0.3, { type: 'triangle', gain: 0.03, a: 0.02 });
    }));
    this.tone(65.4, t, 1.2, { type: 'sine', gain: 0.25, glide: 49 });
  }

  coin() {
    if (!this.ok()) return;
    const t = this.now() + rnd(0, 0.02);
    const f = rnd(2300, 3400);
    this.tone(f, t, 0.18, { type: 'sine', gain: 0.07 });
    this.tone(f * 1.51, t + 0.012, 0.14, { type: 'sine', gain: 0.045 });
    this.tone(f * 2.4, t + 0.02, 0.09, { type: 'sine', gain: 0.025 });
    this.noiseBurst(t, 0.012, { freq: 7000, gain: 0.03, type: 'highpass' });
  }
  coins(n: number, span = 1) {
    if (!this.ok()) return;
    for (let i = 0; i < n; i++) this.after((i / n) * span * 1000 + rnd(0, 40), () => this.coin());
  }

  diceRoll(dur = 1.3) {
    if (!this.ok()) return;
    const t = this.now();
    let at = 0;
    while (at < dur) {
      this.noiseBurst(t + at, 0.045, { freq: rnd(900, 2800), gain: rnd(0.08, 0.2) * (1 - at / (dur * 1.2)), q: 1.4 });
      this.tone(rnd(160, 260), t + at, 0.05, { type: 'triangle', gain: 0.05 * (1 - at / dur) });
      at += rnd(0.06, 0.15) * (1 + at / dur);
    }
    this.noiseBurst(t + dur, 0.09, { freq: 600, gain: 0.25, q: 0.7 });
  }

  step(k: number) {
    if (!this.ok()) return;
    const t = this.now();
    const f = 330 * Math.pow(2, ((k * 2) % 12) / 12);
    this.tone(f, t, 0.08, { type: 'triangle', gain: 0.16, glide: f * 0.8 });
    this.noiseBurst(t, 0.02, { freq: 3000, gain: 0.07 });
  }
  land() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(120, t, 0.2, { gain: 0.3, glide: 55 });
    this.noiseBurst(t, 0.06, { freq: 800, gain: 0.12 });
  }

  card() {
    if (!this.ok()) return;
    const t = this.now();
    this.noiseBurst(t, 0.16, { freq: 1500, sweepTo: 7000, gain: 0.1, type: 'highpass', a: 0.04 });
    this.bell(1318.5, t + 0.1, 0.07, undefined, 0.6);
  }
  reveal(good = true) {
    if (!this.ok()) return;
    const t = this.now();
    if (good) [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.bell(f, t + i * 0.07, 0.1, undefined, 0.9));
    else this.tone(330, t, 0.3, { type: 'triangle', gain: 0.1, glide: 220 });
  }
  chestOpen() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(70, t, 0.55, { type: 'sawtooth', gain: 0.07, glide: 150, lp: 380, a: 0.1 });
    this.noiseBurst(t, 0.5, { freq: 400, sweepTo: 2200, gain: 0.05, q: 2 });
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => this.bell(f, t + 0.45 + i * 0.06, 0.08, undefined, 1.2));
    this.coins(10, 0.8);
  }
  hammer() {
    if (!this.ok()) return;
    const t = this.now();
    for (let i = 0; i < 3; i++) {
      this.noiseBurst(t + i * 0.13, 0.04, { freq: 1800, gain: 0.18, q: 2 });
      this.tone(220, t + i * 0.13, 0.05, { type: 'square', gain: 0.05, lp: 1200 });
    }
    [880, 1318.5].forEach((f, i) => this.bell(f, t + 0.45 + i * 0.08, 0.1));
  }
  levelUp() {
    if (!this.ok()) return;
    const t = this.now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { this.tone(f, t + i * 0.06, 0.22, { type: 'triangle', gain: 0.12 }); this.bell(f * 2, t + i * 0.06, 0.05); });
  }
  bonusEnter() {
    if (!this.ok()) return;
    const t = this.now();
    this.noiseBurst(t, 1.4, { freq: 200, sweepTo: 9000, gain: 0.22, q: 0.6, a: 0.8 });
    [196, 246.94, 293.66, 392].forEach((f) => this.tone(f, t + 1.2, 1.4, { type: 'sawtooth', gain: 0.07, lp: 2600, a: 0.02 }));
    this.tone(49, t + 1.2, 1.6, { type: 'sine', gain: 0.4, glide: 36 });
    this.fanfare(1);
  }
  jackpot(level: number) {
    if (!this.ok()) return;
    const t = this.now();
    this.fanfare(1);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    for (let r = 0; r < 2 + level; r++) notes.forEach((f, i) => this.bell(f, t + r * 0.8 + i * 0.09, 0.12, undefined, 1));
    this.coins(40 + level * 25, 4 + level);
  }

  // ------------------------------------------------------------------------------------------------------
  // Music
  // ------------------------------------------------------------------------------------------------------
  playMusic(track: TrackId, fade = 1.2) {
    if (!this.ctx || track === this.track) return;
    const c = this.ctx;
    // Only one soundtrack is ever scheduled: the interval below belongs to the newest track and the old one is
    // faded out and released, so two ambient tracks cannot play on after a quick succession of changes.
    const t = c.currentTime;
    if (this.trackGain) {
      const old = this.trackGain;
      old.gain.cancelScheduledValues(t);
      old.gain.setTargetAtTime(0.0001, t, fade / 3);
      this.fading.add(old);
      window.setTimeout(() => {
        old.disconnect();
        this.fading.delete(old);
      }, fade * 1500 + 200);
    }
    this.track = track;
    this.trackGain = null;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    if (track === 'none') return;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(1, t + fade);
    g.connect(this.musicGain);
    this.trackGain = g;
    this.bar = 0;
    this.nextBar = t + 0.15;
    const run = () => {
      if (!this.ctx || this.track !== track || this.trackGain !== g) return;
      while (this.nextBar < this.ctx.currentTime + 1.5) {
        this.scheduleBar(track, this.bar++, this.nextBar, g);
        this.nextBar += this.barLength(track);
      }
    };
    run();
    this.timer = window.setInterval(run, 250);
  }

  get currentTrack(): TrackId {
    return this.track;
  }
  /** Number of soundtracks currently audible (the current one, plus any still fading out). */
  get activeTrackCount(): number {
    return (this.trackGain ? 1 : 0) + this.fading.size;
  }

  barLength(track: TrackId) {
    if (track === 'overdrive' || track === 'grid') return overdriveBarLength(track);
    const bpm = track === 'lounge' ? 84 : track === 'free' ? 112 : 128;
    return (60 / bpm) * 4;
  }

  hat(t: number, v: number, dest: AudioNode) {
    this.noiseBurst(t, 0.04, { freq: 7500, type: 'highpass', gain: v, dest, q: 0.5 });
  }
  kick(t: number, v: number, dest: AudioNode) {
    this.tone(120, t, 0.18, { gain: v, glide: 42, dest });
  }

  scheduleBar(track: TrackId, bar: number, t: number, dest: AudioNode) {
    if (track === 'overdrive' || track === 'grid') return scheduleOverdriveBar(this, track, bar, t, dest);
    const bpm = track === 'lounge' ? 84 : track === 'free' ? 112 : 128;
    const spb = 60 / bpm;
    if (track === 'lounge') {
      const chords = [
        { bass: 48, v: [64, 67, 71, 74], mel: [72, 74, 76, 79, 81] },
        { bass: 45, v: [60, 64, 67, 71], mel: [72, 76, 79, 81, 84] },
        { bass: 50, v: [65, 69, 72, 76], mel: [74, 77, 81, 84, 79] },
        { bass: 43, v: [65, 71, 74, 76], mel: [74, 71, 79, 83, 81] },
      ];
      const ch = chords[bar % 4];
      const sw = spb * 0.17;
      // comping: beat 1 long, "and" of 2, beat 4
      [[0, 2.2, 0.075], [1.5 + 0, 0.7, 0.06], [3, 0.8, 0.06]].forEach(([b, d, v]) => {
        ch.v.forEach((m, i) => this.epiano(mtof(m), t + b * spb + (b % 1 ? sw : 0) + i * 0.012, d * spb, v, dest));
      });
      // walking bass
      [0, 1, 2, 3].forEach((b) => {
        const m = [ch.bass, ch.bass + 4, ch.bass + 7, ch.bass + (b === 3 ? 9 : 5)][b];
        this.tone(mtof(m), t + b * spb, spb * 0.9, { type: 'triangle', gain: 0.2, dest, a: 0.01 });
      });
      // brushes
      for (let k = 0; k < 8; k++) this.hat(t + k * spb * 0.5 + (k % 2 ? sw : 0), k % 2 ? 0.035 : 0.05, dest);
      this.noiseBurst(t + spb, 0.14, { freq: 1800, gain: 0.05, dest, q: 0.8 });
      this.noiseBurst(t + 3 * spb, 0.14, { freq: 1800, gain: 0.05, dest, q: 0.8 });
      // vibraphone line
      const n = 3 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) {
        if (Math.random() < 0.3) continue;
        const at = pick([0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
        this.bell(mtof(pick(ch.mel)), t + at * spb + (at % 1 ? sw : 0), 0.05, dest, 1.4);
      }
    } else if (track === 'free') {
      const chords = [
        { bass: 38, v: [62, 66, 69, 74] },
        { bass: 35, v: [62, 66, 71, 74] },
        { bass: 43, v: [62, 67, 71, 74] },
        { bass: 45, v: [64, 69, 73, 76] },
      ];
      const ch = chords[bar % 4];
      ch.v.forEach((m) => this.tone(mtof(m - 12), t, spb * 4, { type: 'sawtooth', gain: 0.03, lp: 1400, a: 0.5, dest }));
      for (let k = 0; k < 16; k++) {
        const m = ch.v[(k * 3 + (k >> 2)) % 4] + (k % 8 > 3 ? 12 : 0);
        this.tone(mtof(m), t + k * spb * 0.25, spb * 0.3, { type: 'triangle', gain: 0.07, dest });
        if (k % 4 === 0) this.bell(mtof(m + 12), t + k * spb * 0.25, 0.035, dest, 0.7);
      }
      for (let b = 0; b < 4; b++) {
        this.kick(t + b * spb, 0.28, dest);
        this.hat(t + (b + 0.5) * spb, 0.05, dest);
        this.tone(mtof(ch.bass), t + b * spb, spb * 0.45, { type: 'sawtooth', gain: 0.1, lp: 600, dest });
      }
      this.noiseBurst(t + spb, 0.12, { freq: 2200, gain: 0.08, dest, q: 0.7 });
      this.noiseBurst(t + 3 * spb, 0.12, { freq: 2200, gain: 0.08, dest, q: 0.7 });
    } else {
      const prog = [
        { root: 48, ch: [64, 67, 72], mel: [72, 74, 76, 79, 81, 84] },
        { root: 45, ch: [61, 64, 67], mel: [73, 76, 79, 81, 85] },
        { root: 50, ch: [60, 66, 69], mel: [74, 78, 81, 84, 86] },
        { root: 43, ch: [59, 62, 65], mel: [74, 77, 79, 83, 86] },
      ];
      const p = prog[bar % 4];
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0) this.tone(mtof(b === 0 ? p.root : p.root + 7), t + b * spb, spb * 0.8, { type: 'triangle', gain: 0.24, dest });
        else p.ch.forEach((m) => this.tone(mtof(m), t + b * spb, spb * 0.35, { type: 'square', gain: 0.035, lp: 2200, dest }));
      }
      for (let k = 0; k < 8; k++) this.hat(t + k * spb * 0.5, k % 2 ? 0.03 : 0.045, dest);
      let prev = pick(p.mel);
      for (let k = 0; k < 8; k++) {
        if (Math.random() < 0.25) continue;
        const m = Math.random() < 0.6 ? pick(p.mel) : prev;
        prev = m;
        this.tone(mtof(m), t + k * spb * 0.5, spb * 0.4, { type: 'triangle', gain: 0.09, dest });
        this.epiano(mtof(m + 12), t + k * spb * 0.5, spb * 0.6, 0.03, dest);
      }
    }
  }

  /** Stops the whirr, the effects that are still waiting to play, and the soundtrack. */
  stopAll() {
    this.loopNodes?.stop();
    this.cancelScheduled();
    this.playMusic('none', 0.3);
  }
}

export const audio = new AudioManager();
