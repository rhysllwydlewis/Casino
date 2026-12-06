import {
  CHANCE_PICKS,
  CHEST_PICKS,
  FREE_SPINS_AWARD,
  MAX_WIN_MULT,
  TOUR_ROLLS,
  type SymbolId,
} from './config';
import { evaluateGrid, gridFromStops, linePence, spinStops, type Grid, type SpinEvaluation } from './evaluate';
import { playChance, playChest, type ChanceResult, type ChestResult } from './cardFeatures';
import { playFreeSpins, type FsResult } from './freeSpins';
import { playTour, type TourResult } from './board';
import type { Rng } from './rng';
import { STRIPS, type StripSet } from './strips';
import type { Scenario } from './scenarios';

export type Feature =
  | { kind: 'CHANCE'; trigger: number; result: ChanceResult; win: number; paid: number }
  | { kind: 'CHEST'; trigger: number; result: ChestResult; win: number; paid: number }
  | { kind: 'TOUR'; trigger: number; source: 'reels' | 'chance'; result: TourResult; win: number; paid: number }
  | { kind: 'FREE_SPINS'; trigger: number; source: 'reels' | 'chance'; result: FsResult; win: number; paid: number };

export interface BaseSpin {
  stops: number[];
  grid: Grid;
  eval: SpinEvaluation;
  lineWin: number;
  scatterWin: number;
  win: number;
}

export interface RoundResult {
  stake: number;
  forced: string | null;
  base: BaseSpin;
  features: Feature[];
  /** Everything credited for the round, after the maximum win cap. */
  totalWin: number;
  capped: boolean;
  /** Component totals (pence) for RTP reporting. Jackpots are reported separately from the rest of the tour. */
  breakdown: {
    lines: number;
    scatter: number;
    freeSpins: number;
    tour: number;
    jackpots: number;
    chest: number;
    chance: number;
  };
}

const FILLER: SymbolId[] = ['TEN', 'JACK', 'QUEEN', 'KING', 'ACE'];
const SPECIAL = new Set<SymbolId>(['SCATTER', 'CHANCE', 'CHEST', 'JACKPOT']);

export interface RoundOptions {
  strips?: StripSet;
  scenario?: Scenario;
}

export function playRound(rng: Rng, stake: number, opts: RoundOptions = {}): RoundResult {
  const strips = opts.strips ?? STRIPS;
  const sc = opts.scenario;
  const stops = spinStops(rng, strips.base);
  const grid = gridFromStops(strips.base, stops);
  if (sc) {
    if (sc.sanitize) {
      for (const col of grid) for (let i = 0; i < col.length; i++) if (SPECIAL.has(col[i])) col[i] = FILLER[rng.int(5)];
    }
    for (const [r, row, sym] of sc.inject) grid[r][row] = sym;
  }
  const ev = evaluateGrid(grid);
  const lineWin = linePence(ev.lineUnits, stake);
  const scatterWin = Math.round(ev.scatterMult * stake);
  const base: BaseSpin = { stops, grid, eval: ev, lineWin, scatterWin, win: lineWin + scatterWin };

  const features: Feature[] = [];
  const c = ev.counts;
  const addFs = (trigger: number, source: 'reels' | 'chance', spins?: number) => {
    const result = playFreeSpins(rng, stake, strips.free, trigger, sc?.fs, spins);
    features.push({ kind: 'FREE_SPINS', trigger, source, result, win: result.total, paid: result.total });
  };
  const addTour = (trigger: number, rolls: number, source: 'reels' | 'chance') => {
    const result = playTour(rng, stake, rolls, sc?.tour);
    features.push({ kind: 'TOUR', trigger, source, result, win: result.total, paid: result.total });
  };

  if (c.CHANCE >= 3) {
    const result = playChance(rng, stake, c.CHANCE);
    features.push({ kind: 'CHANCE', trigger: c.CHANCE, result, win: result.total, paid: result.total });
    for (const f of result.followUps) {
      if (f.kind === 'tour') addTour(0, f.rolls, 'chance');
      else if (f.kind === 'freeSpins') addFs(0, 'chance', f.spins);
    }
  }
  if (c.CHEST >= 3) {
    const result = playChest(rng, stake, c.CHEST);
    features.push({ kind: 'CHEST', trigger: c.CHEST, result, win: result.total, paid: result.total });
  }
  if (c.JACKPOT >= 3) addTour(c.JACKPOT, TOUR_ROLLS[Math.min(c.JACKPOT, 5)], 'reels');
  if (ev.scatterCount >= 3) addFs(ev.scatterCount, 'reels');

  // Maximum win cap, applied from the last feature backwards so earlier prizes are kept whole.
  let sum = base.win + features.reduce((n, f) => n + f.win, 0);
  const cap = MAX_WIN_MULT * stake;
  let capped = false;
  if (sum > cap) {
    capped = true;
    let excess = sum - cap;
    for (let i = features.length - 1; i >= 0 && excess > 0; i--) {
      const cut = Math.min(excess, features[i].paid);
      features[i].paid -= cut;
      excess -= cut;
    }
    sum = cap;
  }

  const breakdown = { lines: lineWin, scatter: scatterWin, freeSpins: 0, tour: 0, jackpots: 0, chest: 0, chance: 0 };
  for (const f of features) {
    if (f.kind === 'FREE_SPINS') breakdown.freeSpins += f.paid;
    else if (f.kind === 'TOUR') {
      breakdown.jackpots += f.result.jackpotTotal;
      breakdown.tour += f.paid - f.result.jackpotTotal;
    } else if (f.kind === 'CHEST') breakdown.chest += f.paid;
    else breakdown.chance += f.paid;
  }
  return { stake, forced: sc?.id ?? null, base, features, totalWin: sum, capped, breakdown };
}

/** Result classification used for honest result messaging. */
export type Outcome = 'net-win' | 'stake-returned' | 'partial-return' | 'no-win';
export function classify(totalWin: number, stake: number): Outcome {
  if (totalWin <= 0) return 'no-win';
  if (totalWin > stake) return 'net-win';
  if (totalWin === stake) return 'stake-returned';
  return 'partial-return';
}

export { CHANCE_PICKS, CHEST_PICKS, FREE_SPINS_AWARD };
