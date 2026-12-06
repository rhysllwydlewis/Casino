import {
  LINE_COUNT,
  PAYLINES,
  PAYTABLE,
  REELS,
  ROWS,
  SCATTER_PAY,
  SPECIAL_NON_SUB,
  type SymbolId,
} from './config';
import type { Rng } from './rng';

/** grid[reel][row], row 0 is the top. */
export type Grid = SymbolId[][];

export interface LineWin {
  line: number;
  symbol: SymbolId;
  count: number;
  /** [reel, row] of every symbol in the winning run. */
  cells: [number, number][];
  /** Pay in multiples of the line bet. */
  units: number;
  hasWild: boolean;
}

export interface SpinEvaluation {
  lineWins: LineWin[];
  /** Total of all line pays in multiples of the line bet (before any multiplier). */
  lineUnits: number;
  scatterCount: number;
  scatterCells: [number, number][];
  /** Scatter pay in multiples of the total bet. */
  scatterMult: number;
  counts: Record<'SCATTER' | 'CHANCE' | 'CHEST' | 'JACKPOT' | 'HOUSES' | 'WILD', number>;
}

const NON_SUB = new Set<SymbolId>(SPECIAL_NON_SUB);

export function spinStops(rng: Rng, strips: SymbolId[][]): number[] {
  return strips.map((s) => rng.int(s.length));
}

export function gridFromStops(strips: SymbolId[][], stops: number[]): Grid {
  return strips.map((strip, r) => Array.from({ length: ROWS }, (_, row) => strip[(stops[r] + row) % strip.length]));
}

export function evaluateGrid(grid: Grid): SpinEvaluation {
  const lineWins: LineWin[] = [];
  let lineUnits = 0;
  for (let li = 0; li < LINE_COUNT; li++) {
    const rows = PAYLINES[li];
    let base: SymbolId | null = null;
    let count = 0;
    let hasWild = false;
    for (let r = 0; r < REELS; r++) {
      const sym = grid[r][rows[r]];
      if (sym === 'WILD') {
        count++;
        hasWild = true;
      } else if (NON_SUB.has(sym)) {
        break;
      } else if (base === null) {
        base = sym;
        count++;
      } else if (sym === base) {
        count++;
      } else {
        break;
      }
    }
    if (count < 3) continue;
    const symbol: SymbolId = base ?? 'TYCOON';
    const pay = PAYTABLE[symbol];
    if (!pay) continue;
    const units = pay[count - 3];
    const cells: [number, number][] = [];
    for (let r = 0; r < count; r++) cells.push([r, rows[r]]);
    lineWins.push({ line: li, symbol, count, cells, units, hasWild });
    lineUnits += units;
  }
  const counts = { SCATTER: 0, CHANCE: 0, CHEST: 0, JACKPOT: 0, HOUSES: 0, WILD: 0 };
  const scatterCells: [number, number][] = [];
  for (let r = 0; r < REELS; r++) {
    for (let row = 0; row < ROWS; row++) {
      const s = grid[r][row];
      if (s in counts) counts[s as keyof typeof counts]++;
      if (s === 'SCATTER') scatterCells.push([r, row]);
    }
  }
  const scatterCount = counts.SCATTER;
  const scatterMult = SCATTER_PAY[Math.min(scatterCount, 5)] ?? 0;
  return { lineWins, lineUnits, scatterCount, scatterCells, scatterMult, counts };
}

/** Pence paid for a line win at a given total bet (integer pence; total bet is always a multiple of 25p). */
export function linePence(units: number, totalBet: number): number {
  return Math.round((units * totalBet) / LINE_COUNT);
}

export function cellsOf(grid: Grid, symbol: SymbolId): [number, number][] {
  const out: [number, number][] = [];
  grid.forEach((col, r) => col.forEach((s, row) => s === symbol && out.push([r, row])));
  return out;
}
