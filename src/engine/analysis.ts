import { LINE_COUNT, PAYING_SYMBOLS, PAYTABLE, ROWS, SCATTER_PAY, type SymbolId } from './config';
import type { StripSet } from './strips';
import { STRIPS } from './strips';

/**
 * Exact (non-simulated) results for the BASE spin. Every stop position on each reel is equally likely and
 * reels are independent, so the symbol seen at any one cell has a known probability. Each payline therefore
 * has an identical expected pay, and the line RTP is that expectation (25 lines x line bet = total bet).
 */
export interface BaseAnalysis {
  lineRtp: number;
  scatterRtp: number;
  /** P(exactly k scatters / chance / chest / jackpot symbols anywhere), k = 0..15. */
  countDist: Record<'SCATTER' | 'CHANCE' | 'CHEST' | 'JACKPOT', number[]>;
  /** P(3 or more). */
  triggerProb: Record<'SCATTER' | 'CHANCE' | 'CHEST' | 'JACKPOT', number>;
  /** Contribution of each paying symbol to the line RTP. */
  bySymbol: Partial<Record<SymbolId, number>>;
  stripLengths: number[];
}

function symbolFreq(strip: SymbolId[], s: SymbolId): number {
  return strip.filter((x) => x === s).length / strip.length;
}

/** Distribution of how many `sym` appear in the 3-row window of one reel. */
function windowDist(strip: SymbolId[], sym: SymbolId): number[] {
  const dist = new Array(ROWS + 1).fill(0);
  for (let i = 0; i < strip.length; i++) {
    let n = 0;
    for (let r = 0; r < ROWS; r++) if (strip[(i + r) % strip.length] === sym) n++;
    dist[n] += 1 / strip.length;
  }
  return dist;
}

function convolve(a: number[], b: number[]): number[] {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
}

export function analyseBase(strips: SymbolId[][] = STRIPS.base): BaseAnalysis {
  const m = (b: SymbolId, reel: number) => symbolFreq(strips[reel], b) + symbolFreq(strips[reel], 'WILD');
  let lineRtp = 0;
  const bySymbol: Partial<Record<SymbolId, number>> = {};
  for (const b of PAYING_SYMBOLS) {
    const pay = PAYTABLE[b];
    if (!pay) continue;
    let contrib = 0;
    for (let k = 3; k <= 5; k++) {
      let p = symbolFreq(strips[0], b); // reel 1 never carries a wild (asserted in tests)
      for (let i = 1; i < k; i++) p *= m(b, i);
      if (k < 5) p *= 1 - m(b, k);
      contrib += p * pay[k - 3];
    }
    bySymbol[b] = contrib;
    lineRtp += contrib;
  }
  const countDist = {} as BaseAnalysis['countDist'];
  const triggerProb = {} as BaseAnalysis['triggerProb'];
  for (const s of ['SCATTER', 'CHANCE', 'CHEST', 'JACKPOT'] as const) {
    let d = [1];
    for (const strip of strips) d = convolve(d, windowDist(strip, s));
    countDist[s] = d;
    triggerProb[s] = d.slice(3).reduce((a, b) => a + b, 0);
  }
  let scatterRtp = 0;
  for (const [k, mult] of Object.entries(SCATTER_PAY)) scatterRtp += countDist.SCATTER[Number(k)] * mult;
  // Counts above 5 are impossible with the configured strips; any such mass is added at the 5x level.
  for (let k = 6; k < countDist.SCATTER.length; k++) scatterRtp += countDist.SCATTER[k] * SCATTER_PAY[5];
  return { lineRtp, scatterRtp, countDist, triggerProb, bySymbol, stripLengths: strips.map((s) => s.length) };
}

export function analyseSet(set: StripSet = STRIPS) {
  return { base: analyseBase(set.base), lines: LINE_COUNT };
}
