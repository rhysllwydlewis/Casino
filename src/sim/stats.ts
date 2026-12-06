import { JACKPOT_LEVELS, type JackpotLevel } from '../engine/config';
import type { RoundResult } from '../engine/round';

export const BUCKETS: { label: string; max: number }[] = [
  { label: 'No win', max: 0 },
  { label: '0 - 1x (partial return)', max: 1 },
  { label: '1x - 2x', max: 2 },
  { label: '2x - 5x', max: 5 },
  { label: '5x - 10x', max: 10 },
  { label: '10x - 25x', max: 25 },
  { label: '25x - 50x', max: 50 },
  { label: '50x - 100x', max: 100 },
  { label: '100x - 500x', max: 500 },
  { label: '500x - 1000x', max: 1000 },
  { label: '1000x+', max: Infinity },
];

/** Online statistics accumulator. Works in integer pence, never mutates results. */
export class Stats {
  spins = 0;
  staked = 0;
  returned = 0;
  comps = { lines: 0, scatter: 0, freeSpins: 0, tour: 0, jackpots: 0, chest: 0, chance: 0 };
  hits = 0;
  lineHits = 0;
  breakEven = 0; // win >= stake
  fsTriggers = 0;
  fsFromChance = 0;
  tourTriggers = 0;
  chestTriggers = 0;
  chanceTriggers = 0;
  anyFeature = 0;
  jackpots: Record<JackpotLevel, number> = { MINI: 0, MINOR: 0, MAJOR: 0, GRAND: 0 };
  retriggers = 0;
  fsSpinsPlayed = 0;
  maxWinMult = 0;
  capped = 0;
  buckets = new Array(BUCKETS.length).fill(0) as number[];
  // Welford for variance of the per-spin return multiple.
  private mean = 0;
  private m2 = 0;

  add(r: RoundResult) {
    this.spins++;
    this.staked += r.stake;
    this.returned += r.totalWin;
    const b = r.breakdown;
    this.comps.lines += b.lines;
    this.comps.scatter += b.scatter;
    this.comps.freeSpins += b.freeSpins;
    this.comps.tour += b.tour;
    this.comps.jackpots += b.jackpots;
    this.comps.chest += b.chest;
    this.comps.chance += b.chance;
    if (r.base.win > 0) this.hits++;
    if (r.base.lineWin > 0) this.lineHits++;
    if (r.totalWin >= r.stake) this.breakEven++;
    if (r.capped) this.capped++;
    if (r.features.length) this.anyFeature++;
    for (const f of r.features) {
      if (f.kind === 'FREE_SPINS') {
        if (f.source === 'reels') this.fsTriggers++;
        else this.fsFromChance++;
        this.retriggers += f.result.retriggers;
        this.fsSpinsPlayed += f.result.totalSpinsPlayed;
      } else if (f.kind === 'TOUR') {
        if (f.source === 'reels') this.tourTriggers++;
        for (const j of f.result.jackpots) this.jackpots[j.level]++;
      } else if (f.kind === 'CHEST') this.chestTriggers++;
      else this.chanceTriggers++;
    }
    const x = r.totalWin / r.stake;
    if (x > this.maxWinMult) this.maxWinMult = x;
    let bi = 0;
    if (x > 0) {
      bi = BUCKETS.findIndex((bk, i) => i > 0 && x <= bk.max);
      if (bi < 0) bi = BUCKETS.length - 1;
    }
    // Wins of exactly the bucket upper bound fall in the lower bucket; a win of 0 falls in "No win".
    this.buckets[bi]++;
    const d = x - this.mean;
    this.mean += d / this.spins;
    this.m2 += d * (x - this.mean);
  }

  get rtp() {
    return this.returned / this.staked;
  }
  /** Standard deviation of the per-spin return multiple (the volatility index). */
  get sd() {
    return Math.sqrt(this.m2 / Math.max(1, this.spins - 1));
  }
  /** 95% confidence half-width on the observed RTP. */
  get ci95() {
    return (1.96 * this.sd) / Math.sqrt(this.spins);
  }
  componentRtp(k: keyof Stats['comps']) {
    return this.comps[k] / this.staked;
  }
}

export const LEVELS = JACKPOT_LEVELS;
