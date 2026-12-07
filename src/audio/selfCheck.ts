import { AudioManager } from './audio';

/**
 * Objective audio checks that need no speaker. Each OVERDRIVE sound and soundtrack is rendered offline through the
 * same gain staging, compressor and limiter the game uses, then measured. This cannot judge how anything sounds;
 * it can show that nothing clips, nothing is silent, and nothing leaves a DC offset or a long dead tail.
 */
export interface AudioCheckRow {
  name: string;
  seconds: number;
  /** Highest absolute sample, 0 to 1. */
  peak: number;
  /** Root mean square level of the whole render. */
  rms: number;
  /** Count of samples at or above 0.999 (hard clipping). */
  clipped: number;
  /** Seconds of the render that are louder than -60 dBFS. */
  audibleSeconds: number;
  /** Mean sample value (DC offset). */
  dc: number;
}

export function measure(name: string, data: Float32Array, sampleRate: number, right?: Float32Array): AudioCheckRow {
  let peak = 0;
  let sum = 0;
  let sq = 0;
  let clipped = 0;
  let audible = 0;
  const n = data.length;
  for (let i = 0; i < n * (right ? 2 : 1); i++) {
    const v = i < n ? data[i] : right![i - n];
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a >= 0.999) clipped++;
    if (a > 0.001) audible++;
    sum += v;
    sq += v * v;
  }
  return {
    name,
    seconds: data.length / sampleRate,
    peak,
    rms: Math.sqrt(sq / Math.max(1, n * (right ? 2 : 1))),
    clipped,
    audibleSeconds: audible / sampleRate / (right ? 2 : 1),
    dc: sum / Math.max(1, n * (right ? 2 : 1)),
  };
}

type Play = (m: AudioManager) => void;

const EFFECTS: { name: string; seconds: number; play: Play }[] = [
  { name: 'switch on', seconds: 2.2, play: (m) => m.od.switchMode(true) },
  { name: 'switch off', seconds: 2.2, play: (m) => m.od.switchMode(false) },
  ...[0, 1, 2, 3, 4].map((i) => ({ name: `reel ${i + 1} stop`, seconds: 1.2, play: (m: AudioManager) => m.od.reelStop(i) })),
  ...[0, 1, 2, 3, 4].map((i) => ({ name: `overlay ${i + 1}`, seconds: 2, play: (m: AudioManager) => m.od.overlay(i) })),
  { name: 'Power Grid entry', seconds: 7, play: (m) => m.od.gridEntry() },
  { name: 'pulse start', seconds: 1.4, play: (m) => m.od.pulseStart() },
  { name: 'travel', seconds: 1, play: (m) => m.od.travel(2) },
  { name: 'segment 1', seconds: 1, play: (m) => m.od.segment(1, 0) },
  { name: 'segment 5', seconds: 1, play: (m) => m.od.segment(5, 4) },
  { name: 'cash small', seconds: 1.5, play: (m) => m.od.cash(0, 1) },
  { name: 'cash large', seconds: 2, play: (m) => m.od.cash(2, 3) },
  { name: 'multiplier', seconds: 2, play: (m) => m.od.mult(2) },
  { name: 'reactor full', seconds: 2.5, play: (m) => m.od.full(1) },
  { name: 'reactor lock', seconds: 2, play: (m) => m.od.lock(1) },
  { name: 'all reactors full', seconds: 6, play: (m) => m.od.allFull() },
  { name: 'calculating', seconds: 3, play: (m) => m.od.calculating() },
  { name: 'collect', seconds: 3, play: (m) => m.od.collect() },
  { name: 'result: celebrate', seconds: 6, play: (m) => m.od.result('celebrate') },
  { name: 'result: neutral', seconds: 5, play: (m) => m.od.result('neutral') },
  { name: 'result: none (net loss)', seconds: 4, play: (m) => m.od.result('none') },
  { name: 'dead pulse', seconds: 1, play: (m) => m.od.dead() },
];

/** Renders everything and returns one row per sound. Takes a few seconds. */
export async function runAudioCheck(onProgress?: (done: number, total: number) => void): Promise<AudioCheckRow[]> {
  const rows: AudioCheckRow[] = [];
  const total = EFFECTS.length + 2;
  let done = 0;
  for (const e of EFFECTS) {
    const { mgr, ctx } = AudioManager.offlineInstance(e.seconds);
    e.play(mgr);
    const buf = await ctx.startRendering();
    rows.push(measure(e.name, buf.getChannelData(0), 44100, buf.getChannelData(1)));
    onProgress?.(++done, total);
  }
  const { mgr } = AudioManager.offlineInstance(1);
  for (const track of ['overdrive', 'grid'] as const) {
    const data = await mgr.renderTrack(track, 4);
    rows.push(measure(`soundtrack: ${track} (4 bars)`, data, 44100));
    onProgress?.(++done, total);
  }
  return rows;
}

/** One line per row for the developer panel and the documentation. */
export function formatAudioCheck(rows: AudioCheckRow[]): string {
  const db = (x: number) => (x > 0 ? (20 * Math.log10(x)).toFixed(1) : '-inf');
  const lines = ['sound                          peak dBFS  rms dBFS  clipped  audible s'];
  for (const r of rows) {
    lines.push(`${r.name.padEnd(30)} ${db(r.peak).padStart(8)}  ${db(r.rms).padStart(8)}  ${String(r.clipped).padStart(7)}  ${r.audibleSeconds.toFixed(2).padStart(9)}`);
  }
  return lines.join('\n');
}
