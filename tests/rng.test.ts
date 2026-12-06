import { describe, expect, it } from 'vitest';
import { CryptoRng, SeededRng, pickWeighted } from '../src/engine/rng';

describe('rng', () => {
  it('seeded generator is reproducible', () => {
    const a = new SeededRng(42);
    const b = new SeededRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('different seeds differ', () => {
    expect(new SeededRng(1).next()).not.toBe(new SeededRng(2).next());
  });
  it('next() stays in [0, 1)', () => {
    const r = new SeededRng(7);
    for (let i = 0; i < 10000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('int(n) is unbiased and in range', () => {
    const r = new SeededRng(9);
    const n = 7;
    const hist = new Array(n).fill(0);
    const N = 140000;
    for (let i = 0; i < N; i++) hist[r.int(n)]++;
    for (const h of hist) expect(Math.abs(h / N - 1 / n)).toBeLessThan(0.006);
  });
  it('crypto generator produces values in range', () => {
    const r = new CryptoRng();
    for (let i = 0; i < 2000; i++) {
      const v = r.int(100);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(100);
      const f = r.next();
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
    }
  });
  it('pickWeighted respects the weights', () => {
    const r = new SeededRng(3);
    const items = [
      { weight: 1, value: 'a' },
      { weight: 3, value: 'b' },
    ];
    let b = 0;
    const N = 40000;
    for (let i = 0; i < N; i++) if (pickWeighted(r, items) === 'b') b++;
    expect(Math.abs(b / N - 0.75)).toBeLessThan(0.01);
  });
});
