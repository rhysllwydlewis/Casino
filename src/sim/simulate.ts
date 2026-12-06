import { SeededRng } from '../engine/rng';
import { playRound } from '../engine/round';
import { Stats } from './stats';

export interface SimOptions {
  spins: number;
  seed: number;
  /** Stake in pence. Results are reported as multiples of the stake, so the choice only affects rounding. */
  stake?: number;
  onProgress?: (done: number) => void;
}

/**
 * Runs the real game engine with no rendering. Forced developer scenarios are never used here: playRound is
 * called without a scenario, so every simulated round is a normal random round.
 */
export function simulate(opts: SimOptions): Stats {
  const rng = new SeededRng(opts.seed);
  const stats = new Stats();
  const stake = opts.stake ?? 1000;
  for (let i = 0; i < opts.spins; i++) {
    stats.add(playRound(rng, stake));
    if (opts.onProgress && i % 100000 === 99999) opts.onProgress(i + 1);
  }
  return stats;
}
