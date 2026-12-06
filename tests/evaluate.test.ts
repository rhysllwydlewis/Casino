import { describe, expect, it } from 'vitest';
import { LINE_COUNT, PAYLINES, PAYTABLE, REELS, ROWS, SCATTER_PAY, type SymbolId } from '../src/engine/config';
import { evaluateGrid, linePence, type Grid } from '../src/engine/evaluate';

const fill = (s: SymbolId): Grid => Array.from({ length: REELS }, () => Array.from({ length: ROWS }, () => s));
/** A grid in which no payline can pay: alternating low symbols per reel. */
function dead(): Grid {
  return Array.from({ length: REELS }, (_, r) => Array.from({ length: ROWS }, () => (r % 2 === 0 ? 'TEN' : 'JACK') as SymbolId));
}

describe('paylines', () => {
  it('has 25 distinct lines of 5 valid rows', () => {
    expect(PAYLINES.length).toBe(25);
    expect(LINE_COUNT).toBe(25);
    const keys = new Set(PAYLINES.map((l) => l.join('')));
    expect(keys.size).toBe(25);
    for (const l of PAYLINES) {
      expect(l.length).toBe(REELS);
      for (const r of l) expect(r >= 0 && r < ROWS).toBe(true);
    }
  });
});

describe('line evaluation', () => {
  it('pays nothing on a dead grid', () => {
    const e = evaluateGrid(dead());
    expect(e.lineUnits).toBe(0);
    expect(e.scatterMult).toBe(0);
  });
  it('a full screen of one symbol wins on every line with five of a kind', () => {
    const e = evaluateGrid(fill('HOTEL'));
    expect(e.lineWins.length).toBe(25);
    expect(e.lineUnits).toBe(25 * PAYTABLE.HOTEL![2]);
    expect(e.lineWins.every((w) => w.count === 5)).toBe(true);
  });
  it('pays three, four and five of a kind from reel 1', () => {
    for (const [n, idx] of [[3, 0], [4, 1], [5, 2]] as const) {
      const g = dead();
      for (let r = 0; r < n; r++) g[r][1] = 'KEY';
      if (n < 5) g[n][1] = 'TEN';
      if (n === 3) g[3][1] = 'JACK';
      const e = evaluateGrid(g);
      const w = e.lineWins.find((x) => x.line === PAYLINES.findIndex((l) => l.every((v) => v === 1)));
      expect(w?.count).toBe(n);
      expect(w?.units).toBe(PAYTABLE.KEY![idx]);
    }
  });
  it('does not pay a run that does not start on reel 1', () => {
    const g = dead();
    for (let r = 1; r < 5; r++) g[r][1] = 'KEY';
    g[0][1] = 'TEN';
    const e = evaluateGrid(g);
    expect(e.lineWins.find((w) => w.symbol === 'KEY')).toBeUndefined();
  });
  it('wild substitutes for paying symbols', () => {
    const g = dead();
    g[0][1] = 'KEY';
    g[1][1] = 'WILD';
    g[2][1] = 'KEY';
    g[3][1] = 'WILD';
    g[4][1] = 'KEY';
    const mid = PAYLINES.findIndex((l) => l.every((v) => v === 1));
    const w = evaluateGrid(g).lineWins.find((x) => x.line === mid)!;
    expect(w.count).toBe(5);
    expect(w.symbol).toBe('KEY');
    expect(w.hasWild).toBe(true);
  });
  it('wild does not replace scatter, chance, chest or jackpot symbols, and those break a line', () => {
    for (const special of ['SCATTER', 'CHANCE', 'CHEST', 'JACKPOT'] as SymbolId[]) {
      const g = dead();
      g[0][1] = 'KEY';
      g[1][1] = 'KEY';
      g[2][1] = special;
      g[3][1] = 'KEY';
      g[4][1] = 'KEY';
      const mid = PAYLINES.findIndex((l) => l.every((v) => v === 1));
      const w = evaluateGrid(g).lineWins.find((x) => x.line === mid);
      expect(w).toBeUndefined();
    }
  });
  it('wilds on reels 2 to 4 only: a leading run of wilds pays as the best matching symbol or tycoon', () => {
    const g = dead();
    g[0][1] = 'WILD';
    g[1][1] = 'WILD';
    g[2][1] = 'WILD';
    g[3][1] = 'TEN';
    g[4][1] = 'JACK';
    const mid = PAYLINES.findIndex((l) => l.every((v) => v === 1));
    const w = evaluateGrid(g).lineWins.find((x) => x.line === mid)!;
    expect(w.count).toBe(4);
    expect(w.symbol).toBe('TEN');
  });
  it('line pence are exact integers', () => {
    expect(linePence(25, 2500)).toBe(2500);
    expect(Number.isInteger(linePence(160, 1000))).toBe(true);
    expect(linePence(160, 1000)).toBe(6400);
  });
});

describe('scatters', () => {
  const put = (n: number): Grid => {
    const g = dead();
    const cells: [number, number][] = [[0, 0], [1, 2], [2, 1], [3, 0], [4, 2]];
    cells.slice(0, n).forEach(([r, row]) => (g[r][row] = 'SCATTER'));
    return g;
  };
  it('pays 2x, 10x and 50x the total bet for 3, 4 and 5 scatters and pays nothing below three', () => {
    expect(evaluateGrid(put(2)).scatterMult).toBe(0);
    expect(evaluateGrid(put(3)).scatterMult).toBe(SCATTER_PAY[3]);
    expect(evaluateGrid(put(4)).scatterMult).toBe(SCATTER_PAY[4]);
    expect(evaluateGrid(put(5)).scatterMult).toBe(SCATTER_PAY[5]);
  });
  it('counts scatters anywhere regardless of paylines', () => {
    expect(evaluateGrid(put(5)).scatterCount).toBe(5);
  });
});
