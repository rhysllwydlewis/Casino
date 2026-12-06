/**
 * Random number generation.
 *
 * - CryptoRng: used in the browser. Backed by crypto.getRandomValues with rejection sampling, so integer
 *   draws are unbiased.
 * - SeededRng: sfc32. Used by the simulator and tests so that results are reproducible.
 *
 * Neither is ever influenced by balance, stake history, session length or player behaviour.
 */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Unbiased integer in [0, n). */
  int(n: number): number;
}

export class CryptoRng implements Rng {
  private buf = new Uint32Array(512);
  private idx = 512;

  private u32(): number {
    if (this.idx >= this.buf.length) {
      globalThis.crypto.getRandomValues(this.buf);
      this.idx = 0;
    }
    return this.buf[this.idx++];
  }

  next(): number {
    // 53 bits of entropy from two 32-bit words.
    const hi = this.u32() >>> 5;
    const lo = this.u32() >>> 6;
    return (hi * 67108864 + lo) / 9007199254740992;
  }

  int(n: number): number {
    if (!Number.isInteger(n) || n <= 0) throw new RangeError(`int(n): n must be a positive integer, got ${n}`);
    const limit = Math.floor(4294967296 / n) * n;
    let v = this.u32();
    while (v >= limit) v = this.u32();
    return v % n;
  }
}

export class SeededRng implements Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed = 1) {
    // splitmix32 to expand the seed into sfc32 state.
    let s = seed >>> 0;
    const sm = () => {
      s = (s + 0x9e3779b9) >>> 0;
      let z = s;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      return (z ^ (z >>> 16)) >>> 0;
    };
    this.a = sm();
    this.b = sm();
    this.c = sm();
    this.d = sm();
    for (let i = 0; i < 16; i++) this.u32();
  }

  private u32(): number {
    const t = (((this.a + this.b) >>> 0) + this.d) >>> 0;
    this.d = (this.d + 1) >>> 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) >>> 0;
    this.c = ((this.c << 21) | (this.c >>> 11)) >>> 0;
    this.c = (this.c + t) >>> 0;
    return t;
  }

  next(): number {
    return this.u32() / 4294967296;
  }

  int(n: number): number {
    const limit = Math.floor(4294967296 / n) * n;
    let v = this.u32();
    while (v >= limit) v = this.u32();
    return v % n;
  }
}

/** Weighted pick. Weights need not sum to anything in particular. */
export function pickWeighted<T>(rng: Rng, items: readonly { weight: number; value: T }[]): T {
  let total = 0;
  for (const it of items) total += it.weight;
  let r = rng.next() * total;
  for (const it of items) {
    r -= it.weight;
    if (r < 0) return it.value;
  }
  return items[items.length - 1].value;
}
