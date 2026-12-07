import { SeededRng } from '../engine/rng';
import { playPowerGrid } from '../engine/overdrive/powerGrid';
import { playOverdriveRound } from '../engine/overdrive/round';
import { OverdriveStats, PowerGridStats } from './overdriveStats';

export interface OdSimOptions {
  spins: number;
  seed: number;
  stake?: number;
  onProgress?: (done: number) => void;
}

/** Full paid spins with OVERDRIVE on: the real base-game engine plus the OVERDRIVE layer. No forced scenarios. */
export function simulateOverdrive(opts: OdSimOptions): OverdriveStats {
  const rng = new SeededRng(opts.seed);
  const stats = new OverdriveStats();
  const stake = opts.stake ?? 1000;
  for (let i = 0; i < opts.spins; i++) {
    stats.add(playOverdriveRound(rng, stake));
    if (opts.onProgress && i % 100000 === 99999) opts.onProgress(i + 1);
  }
  return stats;
}

/** Power Grid rounds on their own, so a rare feature gets millions of samples instead of one in 190 spins. */
export function simulatePowerGrid(opts: { runs: number; seed: number; stake?: number; onProgress?: (done: number) => void }): PowerGridStats {
  const rng = new SeededRng(opts.seed);
  const stats = new PowerGridStats();
  const stake = opts.stake ?? 1000;
  for (let i = 0; i < opts.runs; i++) {
    stats.add(playPowerGrid(rng, stake));
    if (opts.onProgress && i % 1_000_000 === 999_999) opts.onProgress(i + 1);
  }
  return stats;
}
