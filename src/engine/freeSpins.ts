import {
  FREE_SPINS_AWARD,
  FREE_SPINS_RETRIGGER,
  LINE_COUNT,
  MAX_FREE_SPINS,
  type SymbolId,
} from './config';
import { evaluateGrid, gridFromStops, linePence, spinStops, type Grid, type SpinEvaluation } from './evaluate';
import type { Rng } from './rng';

/** The Property Portfolio built during free spins. Four HOUSES symbols make a hotel; each hotel adds +1 to the multiplier. */
export interface Plot {
  name: string;
  group: 'BROWN' | 'GREEN' | 'DBLUE';
}
export const PLOTS: Plot[] = [
  { name: 'Old Kent Road', group: 'BROWN' },
  { name: 'Whitechapel Road', group: 'BROWN' },
  { name: 'Regent Street', group: 'GREEN' },
  { name: 'Oxford Street', group: 'GREEN' },
  { name: 'Bond Street', group: 'GREEN' },
  { name: 'Park Lane', group: 'DBLUE' },
  { name: 'Mayfair', group: 'DBLUE' },
];
export const HOUSES_PER_HOTEL = 4;
/** Group completion awards, as multiples of the total bet. */
export const GROUP_AWARD: Record<Plot['group'], number> = { BROWN: 10, GREEN: 40, DBLUE: 150 };

export interface HouseEvent {
  plot: number;
  houses: number;
  hotel: boolean;
  /** Set when this event completed a colour group. */
  groupCompleted?: Plot['group'];
}

export interface FsSpin {
  index: number;
  stops: number[];
  grid: Grid;
  eval: SpinEvaluation;
  /** Multiplier applied to this spin (after any hotels built by this spin). */
  multiplier: number;
  houseEvents: HouseEvent[];
  lineWin: number;
  scatterWin: number;
  groupAward: number;
  spinWin: number;
  retriggerSpins: number;
  spinsLeftAfter: number;
  totalAfter: number;
  portfolioAfter: { houses: number[]; hotels: boolean[] };
}

export interface FsResult {
  initialSpins: number;
  totalSpinsPlayed: number;
  spins: FsSpin[];
  total: number;
  hotelsBuilt: number;
  finalMultiplier: number;
  retriggers: number;
}

export interface FsScript {
  /** Cells forced on particular free spins: spin index -> [reel, row, symbol][] */
  inject?: Record<number, [number, number, SymbolId][]>;
}

export function playFreeSpins(
  rng: Rng,
  stake: number,
  strips: SymbolId[][],
  triggerCount: number,
  script?: FsScript,
  initialSpinsOverride?: number,
): FsResult {
  const initialSpins = initialSpinsOverride ?? FREE_SPINS_AWARD[Math.min(triggerCount, 5)] ?? 10;
  let spinsLeft = initialSpins;
  let granted = initialSpins;
  const houses = PLOTS.map(() => 0);
  const hotels = PLOTS.map(() => false);
  let hotelsBuilt = 0;
  let total = 0;
  let retriggers = 0;
  const spins: FsSpin[] = [];

  while (spinsLeft > 0) {
    const index = spins.length;
    spinsLeft -= 1;
    const stops = spinStops(rng, strips);
    const grid = gridFromStops(strips, stops);
    const inj = script?.inject?.[index];
    if (inj) for (const [r, row, sym] of inj) grid[r][row] = sym;
    const ev = evaluateGrid(grid);

    // Property development happens before the wins are valued, so a hotel built by this spin counts.
    const houseEvents: HouseEvent[] = [];
    let groupAward = 0;
    for (let h = 0; h < ev.counts.HOUSES; h++) {
      const plot = hotels.findIndex((b) => !b);
      if (plot < 0) break;
      houses[plot] += 1;
      const hotel = houses[plot] >= HOUSES_PER_HOTEL;
      const he: HouseEvent = { plot, houses: houses[plot], hotel };
      if (hotel) {
        hotels[plot] = true;
        hotelsBuilt += 1;
        const g = PLOTS[plot].group;
        if (PLOTS.every((p, i) => p.group !== g || hotels[i])) {
          he.groupCompleted = g;
          groupAward += Math.round(GROUP_AWARD[g] * stake);
        }
      }
      houseEvents.push(he);
    }
    const multiplier = 1 + hotelsBuilt;
    const lineWin = Math.round(linePence(ev.lineUnits, stake) * multiplier);
    const scatterWin = Math.round(ev.scatterMult * stake * multiplier);
    const spinWin = lineWin + scatterWin + groupAward;
    total += spinWin;

    let retriggerSpins = 0;
    if (ev.scatterCount >= 3) {
      const add = FREE_SPINS_RETRIGGER[Math.min(ev.scatterCount, 5)] ?? 0;
      retriggerSpins = Math.max(0, Math.min(add, MAX_FREE_SPINS - granted));
      if (retriggerSpins > 0) {
        spinsLeft += retriggerSpins;
        granted += retriggerSpins;
        retriggers += 1;
      }
    }
    spins.push({
      index,
      stops,
      grid,
      eval: ev,
      multiplier,
      houseEvents,
      lineWin,
      scatterWin,
      groupAward,
      spinWin,
      retriggerSpins,
      spinsLeftAfter: spinsLeft,
      totalAfter: total,
      portfolioAfter: { houses: [...houses], hotels: [...hotels] },
    });
  }
  return {
    initialSpins,
    totalSpinsPlayed: spins.length,
    spins,
    total,
    hotelsBuilt,
    finalMultiplier: 1 + hotelsBuilt,
    retriggers,
  };
}

export { LINE_COUNT };
