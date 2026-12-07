import { OVERLAY_COUNT } from '../engine/overdrive/config';
import type { OverdriveRoundResult } from '../engine/overdrive/round';
import type { PgResult } from '../engine/overdrive/powerGrid';
import { PG_REACTORS, PG_MAX_WIN } from '../engine/overdrive/config';

/** Welford running mean and variance. */
export class Running {
  n = 0;
  mean = 0;
  private m2 = 0;
  max = 0;
  add(x: number) {
    this.n++;
    const d = x - this.mean;
    this.mean += d / this.n;
    this.m2 += d * (x - this.mean);
    if (x > this.max) this.max = x;
  }
  get sd() {
    return Math.sqrt(this.m2 / Math.max(1, this.n - 1));
  }
  /** 95% half-width on the mean. */
  get ci95() {
    return (1.96 * this.sd) / Math.sqrt(Math.max(1, this.n));
  }
}

/** Statistics for full paid spins with OVERDRIVE on (base game and extra stake together). */
export class OverdriveStats {
  spins = 0;
  baseStaked = 0;
  odStaked = 0;
  baseReturned = 0;
  odReturned = 0;
  surgeReturned = 0;
  pgReturned = 0;
  overlayDist = new Array(OVERLAY_COUNT + 1).fill(0) as number[];
  pgTriggers = 0;
  fullGrids = 0;
  pgCapped = 0;
  /** Per-spin return multiples, for the uncertainty on each RTP figure. */
  combined = new Running();
  baseOnly = new Running();
  odOnly = new Running();
  maxCombinedMult = 0;

  add(r: OverdriveRoundResult) {
    this.spins++;
    this.baseStaked += r.baseStake;
    this.odStaked += r.odStake;
    this.baseReturned += r.base.totalWin;
    this.odReturned += r.odWin;
    this.surgeReturned += r.surge;
    this.overlayDist[r.overlayCount]++;
    if (r.powerGrid) {
      this.pgTriggers++;
      this.pgReturned += r.powerGrid.total;
      if (r.powerGrid.fullGrid) this.fullGrids++;
      if (r.powerGrid.capped) this.pgCapped++;
    }
    this.combined.add(r.totalWin / r.totalStake);
    this.baseOnly.add(r.base.totalWin / r.baseStake);
    this.odOnly.add(r.odWin / r.odStake);
    const m = r.totalWin / r.totalStake;
    if (m > this.maxCombinedMult) this.maxCombinedMult = m;
  }
  get staked() {
    return this.baseStaked + this.odStaked;
  }
  get returned() {
    return this.baseReturned + this.odReturned;
  }
  get combinedRtp() {
    return this.returned / this.staked;
  }
  get baseRtp() {
    return this.baseReturned / this.baseStaked;
  }
  get odRtp() {
    return this.odReturned / this.odStaked;
  }
}

/** Statistics for Power Grid rounds played in isolation (independent feature simulation). */
export class PowerGridStats {
  runs = 0;
  units = new Running();
  fullGrid = 0;
  capped = 0;
  fullCount = new Array(PG_REACTORS + 1).fill(0) as number[];
  pulses = new Running();
  maxUnits = 0;
  zeroPrize = 0;

  add(r: PgResult) {
    this.runs++;
    const u = r.total / r.stake;
    this.units.add(u);
    this.pulses.add(r.pulses.length);
    if (r.fullGrid) this.fullGrid++;
    if (r.capped) this.capped++;
    this.fullCount[r.reactors.filter((x) => x.full).length]++;
    if (u > this.maxUnits) this.maxUnits = u;
    if (r.total === 0) this.zeroPrize++;
  }
}
export { PG_MAX_WIN };
