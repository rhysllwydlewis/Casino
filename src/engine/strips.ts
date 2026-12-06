import { REELS, SYMBOL_IDS, type StripCounts, type SymbolId, BASE_COUNTS, FREE_COUNTS } from './config';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds one reel strip from symbol counts. Symbols are spaced as evenly as possible (rarest first, so the
 * special symbols never clump), then adjacent duplicates are removed. Fully deterministic for a given seed.
 */
export function buildStrip(counts: Partial<Record<SymbolId, number>>, seed: number): SymbolId[] {
  const entries = SYMBOL_IDS.map((s) => [s, counts[s] ?? 0] as const).filter(([, c]) => c > 0);
  const len = entries.reduce((n, [, c]) => n + c, 0);
  const slots: (SymbolId | null)[] = new Array(len).fill(null);
  const rnd = mulberry32(seed);
  const ordered = [...entries].sort((a, b) => a[1] - b[1]);
  for (const [sym, count] of ordered) {
    const phase = rnd();
    for (let k = 0; k < count; k++) {
      const target = Math.floor(((k + phase) / count) * len) % len;
      for (let d = 0; d < len; d++) {
        const a = (target + d) % len;
        if (slots[a] === null) {
          slots[a] = sym;
          break;
        }
        const b = (target - d + len) % len;
        if (slots[b] === null) {
          slots[b] = sym;
          break;
        }
      }
    }
  }
  const out = slots as SymbolId[];
  // Remove adjacent duplicates (circular) by swapping with the nearest different symbol.
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < len; i++) {
      const j = (i + 1) % len;
      if (out[i] !== out[j]) continue;
      for (let d = 2; d < len; d++) {
        const k = (j + d) % len;
        const kp = (k - 1 + len) % len;
        const kn = (k + 1) % len;
        if (out[k] !== out[i] && out[kp] !== out[j] && out[kn] !== out[j] && out[i] !== out[kn]) {
          [out[j], out[k]] = [out[k], out[j]];
          break;
        }
      }
    }
  }
  return out;
}

export function buildStrips(table: StripCounts, seedBase: number): SymbolId[][] {
  return Array.from({ length: REELS }, (_, r) => {
    const counts: Partial<Record<SymbolId, number>> = {};
    for (const s of SYMBOL_IDS) {
      const row = table[s];
      if (row && row[r] > 0) counts[s] = row[r];
    }
    return buildStrip(counts, seedBase + r * 101);
  });
}

export interface StripSet {
  base: SymbolId[][];
  free: SymbolId[][];
}

export function makeStripSet(base = BASE_COUNTS, free = FREE_COUNTS): StripSet {
  return { base: buildStrips(base, 7001), free: buildStrips(free, 9001) };
}

export const STRIPS: StripSet = makeStripSet();
