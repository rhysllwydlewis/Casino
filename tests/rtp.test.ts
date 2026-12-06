import { describe, expect, it } from 'vitest';
import { analyseBase } from '../src/engine/analysis';
import { STRIPS } from '../src/engine/strips';
import { BASE_COUNTS, FREE_COUNTS, REELS } from '../src/engine/config';
import { simulate } from '../src/sim/simulate';

describe('mathematics', () => {
  it('strips match the configured symbol counts', () => {
    for (let r = 0; r < REELS; r++) {
      let total = 0;
      for (const [sym, counts] of Object.entries(BASE_COUNTS)) {
        const n = STRIPS.base[r].filter((s) => s === sym).length;
        expect(n).toBe(counts![r]);
        total += n;
      }
      expect(STRIPS.base[r].length).toBe(total);
      let ft = 0;
      for (const [sym, counts] of Object.entries(FREE_COUNTS)) {
        expect(STRIPS.free[r].filter((s) => s === sym).length).toBe(counts![r]);
        ft += counts![r];
      }
      expect(STRIPS.free[r].length).toBe(ft);
    }
  });
  it('the exact base-game return is positive and the trigger probabilities are small', () => {
    const a = analyseBase();
    expect(a.lineRtp).toBeGreaterThan(0.1);
    expect(a.lineRtp + a.scatterRtp).toBeLessThan(0.6);
    for (const k of ['SCATTER', 'CHANCE', 'CHEST', 'JACKPOT'] as const) {
      expect(a.triggerProb[k]).toBeGreaterThan(0.0005);
      expect(a.triggerProb[k]).toBeLessThan(0.02);
    }
  });
  it('simulated line and scatter return matches the exact analysis', () => {
    const exact = analyseBase();
    const s = simulate({ spins: 600_000, seed: 424242 });
    const sim = (s.comps.lines + s.comps.scatter) / s.staked;
    expect(Math.abs(sim - (exact.lineRtp + exact.scatterRtp))).toBeLessThan(0.012);
  });
  it('total return is close to 96% and every stake level returns the same share', () => {
    const s = simulate({ spins: 1_500_000, seed: 20260101 });
    expect(s.rtp).toBeGreaterThan(0.93);
    expect(s.rtp).toBeLessThan(0.99);
    const small = simulate({ spins: 300_000, seed: 5, stake: 100 });
    expect(Math.abs(small.rtp - s.rtp)).toBeLessThan(0.06);
  }, 60000);
  it('hit frequency is between 20% and 35%', () => {
    const s = simulate({ spins: 200_000, seed: 8 });
    expect(s.hits / s.spins).toBeGreaterThan(0.2);
    expect(s.hits / s.spins).toBeLessThan(0.35);
  });
  it('forced scenarios never enter the simulation', () => {
    const s = simulate({ spins: 20_000, seed: 9 });
    expect(s.spins).toBe(20_000);
  });
});
