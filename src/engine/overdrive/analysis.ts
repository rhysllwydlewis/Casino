import {
  OVERLAY_CHANCE,
  PG_CASH,
  PG_CORE_BONUS,
  PG_FULL_GRID,
  PG_MAX_PULSES,
  PG_MAX_WIN,
  PG_MULT,
  PG_OUTCOMES,
  PG_PULSES,
  PG_REACTORS,
  PG_SEGMENTS,
  PG_WEIGHT_TOTAL,
  SURGE_PERMILLE,
  meanOf,
} from './config';
import { overlayCountDistribution } from './overlays';

/**
 * Exact (non-simulated) OVERDRIVE mathematics.
 *
 * The Power Grid expectation is computed by forward dynamic programming over the joint charge state of all five
 * reactors, the number of pulses left and the pulse number. The five reactors are exchangeable (they share one
 * outcome table), so the expected prize of one tagged reactor times five is the expected sum of the five. For the
 * tagged reactor the first moments C (cash), M (multiplier steps) and C*M are carried along, which is all that is
 * needed because a reactor's prize is C*(1+M) + core bonus when full and C when not.
 */
export interface PowerGridAnalysis {
  /** Expected total in units of the OVERDRIVE stake, before the maximum-win cap. */
  expectedUnits: number;
  /** Probability of exactly k full reactors at the end, k = 0..5. */
  fullCountDist: number[];
  fullGridProb: number;
  /** P(a given reactor ends full). */
  reactorFullProb: number;
  expectedPulses: number;
  pulseCountDist: number[];
  /** Expected prize of one reactor in units. */
  expectedReactorUnits: number;
  /** Per-reactor expected cash units and multiplier steps (before the full condition). */
  maxReactorUnits: number;
  /** Maximum theoretically possible raw total (before the cap) in units. */
  maxRawUnits: number;
  /** Maximum paid (after the cap) in units. */
  maxPaidUnits: number;
}

const BASE6 = Array.from({ length: PG_REACTORS + 1 }, (_, i) => Math.pow(PG_SEGMENTS + 1, i));

export function maxReactorPrizeUnits(): number {
  const cmax = Math.max(...PG_CASH.map((c) => c.value));
  const mmax = Math.max(...PG_MULT.map((m) => m.value));
  let best = 0;
  // Every useful outcome adds at least one segment. Enumerate sequences that finish at or beyond full charge.
  const useful = PG_OUTCOMES.filter((o) => o.segments > 0);
  const walk = (charge: number, cash: number, mult: number) => {
    if (charge >= PG_SEGMENTS) {
      best = Math.max(best, cash * (1 + mult) + PG_CORE_BONUS);
      return;
    }
    for (const o of useful) {
      walk(charge + o.segments, cash + (o.id === 'cash' ? cmax : 0), mult + (o.id === 'mult' ? mmax : 0));
    }
  };
  walk(0, 0, 0);
  return best;
}

export function analysePowerGrid(): PowerGridAnalysis {
  const T = PG_WEIGHT_TOTAL;
  const seg = (s: number) => PG_OUTCOMES.filter((o) => o.segments === s).reduce((n, o) => n + o.weight, 0) / T;
  const q = [seg(0), seg(1), seg(2)];
  const meanCash = meanOf(PG_CASH);
  const meanMult = meanOf(PG_MULT);
  type Tag = { prob: number; segments: number; cashMean: number; multMean: number };
  const tagged: Tag[] = PG_OUTCOMES.map((o) => ({
    prob: o.weight / T,
    segments: o.segments,
    cashMean: o.id === 'cash' ? meanCash : 0,
    multMean: o.id === 'mult' ? meanMult : 0,
  }));
  const LOCKED: Tag = { prob: 1, segments: 0, cashMean: 0, multMean: 0 };

  // layer key = charge-state index * 4 + pulses left; value = [P, E[C;state], E[M;state], E[C*M;state]]
  type Layer = Map<number, Float64Array>;
  let layer: Layer = new Map([[0 * 4 + PG_PULSES, Float64Array.from([1, 0, 0, 0])]]);

  const fullCountDist = new Array(PG_REACTORS + 1).fill(0) as number[];
  const pulseCountDist = new Array(PG_MAX_PULSES + 1).fill(0) as number[];
  let expectedReactor = 0;
  let expectedPulses = 0;
  let reactorFull = 0;

  const decode = (k: number) => {
    const c: number[] = [];
    for (let i = 0; i < PG_REACTORS; i++) c.push(Math.floor(k / BASE6[i]) % (PG_SEGMENTS + 1));
    return c;
  };

  for (let n = 0; n <= PG_MAX_PULSES && layer.size; n++) {
    const next: Layer = new Map();
    for (const [key, mom] of layer) {
      const left = key % 4;
      const c = decode(Math.floor(key / 4));
      const [P, C, M, CM] = mom;
      if (c.every((x) => x >= PG_SEGMENTS) || left === 0 || n === PG_MAX_PULSES) {
        const fulls = c.filter((x) => x >= PG_SEGMENTS).length;
        fullCountDist[fulls] += P;
        pulseCountDist[n] += P;
        expectedPulses += P * n;
        const f0 = c[0] >= PG_SEGMENTS;
        if (f0) reactorFull += P;
        expectedReactor += f0 ? C + CM + PG_CORE_BONUS * P : C;
        continue;
      }
      const rec = (i: number, ns: number, prob: number, charged: boolean, tag: Tag) => {
        if (i === PG_REACTORS) {
          const nk = ns * 4 + (charged ? PG_PULSES : left - 1);
          let v = next.get(nk);
          if (!v) next.set(nk, (v = new Float64Array(4)));
          v[0] += prob * P;
          v[1] += prob * (C + tag.cashMean * P);
          v[2] += prob * (M + tag.multMean * P);
          v[3] += prob * (CM + tag.cashMean * M + tag.multMean * C);
          return;
        }
        if (c[i] >= PG_SEGMENTS) {
          rec(i + 1, ns + c[i] * BASE6[i], prob, charged, tag);
          return;
        }
        if (i === 0) {
          for (const o of tagged) {
            const a = Math.min(PG_SEGMENTS - c[0], o.segments);
            rec(1, ns + (c[0] + a), prob * o.prob, charged || a > 0, o);
          }
          return;
        }
        for (let s = 0; s <= 2; s++) {
          if (!q[s]) continue;
          const a = Math.min(PG_SEGMENTS - c[i], s);
          rec(i + 1, ns + (c[i] + a) * BASE6[i], prob * q[s], charged || a > 0, tag);
        }
      };
      rec(0, 0, 1, false, LOCKED);
    }
    layer = next;
  }
  return finishAnalysis(expectedReactor, expectedPulses, fullCountDist, pulseCountDist, reactorFull);
}

function finishAnalysis(
  expectedReactor: number,
  expectedPulses: number,
  fullCountDist: number[],
  pulseCountDist: number[],
  reactorFull: number,
): PowerGridAnalysis {
  const fullGridProb = fullCountDist[PG_REACTORS];
  const maxReactor = maxReactorPrizeUnits();
  const maxRaw = PG_REACTORS * maxReactor + PG_FULL_GRID;
  return {
    expectedUnits: PG_REACTORS * expectedReactor + PG_FULL_GRID * fullGridProb,
    fullCountDist,
    fullGridProb,
    reactorFullProb: reactorFull,
    expectedPulses,
    pulseCountDist,
    expectedReactorUnits: expectedReactor,
    maxReactorUnits: maxReactor,
    maxRawUnits: maxRaw,
    maxPaidUnits: Math.min(maxRaw, PG_MAX_WIN),
  };
}

export interface OverdriveAnalysis {
  overlayDist: number[];
  /** P(all five overlays), the Power Grid trigger. */
  triggerProb: number;
  oneInTrigger: number;
  surgeRtp: number;
  surgeProb: number;
  pg: PowerGridAnalysis;
  /** Return on the extra stake: surge + trigger probability x expected Power Grid. */
  powerGridRtp: number;
  overdriveRtp: number;
  /** Combined RTP when the base game returns `baseRtp` on the base stake and OVERDRIVE doubles the stake. */
  combinedRtp: (baseRtp: number, stakePercent?: number) => number;
}

export function analyseOverdrive(): OverdriveAnalysis {
  const dist = overlayCountDistribution();
  const trigger = dist[dist.length - 1];
  const surgeRtp = Object.entries(SURGE_PERMILLE).reduce((n, [k, pm]) => n + dist[Number(k)] * (pm / 1000), 0);
  const surgeProb = Object.keys(SURGE_PERMILLE).reduce((n, k) => (SURGE_PERMILLE[Number(k)] > 0 ? n + dist[Number(k)] : n), 0);
  const pg = analysePowerGrid();
  const powerGridRtp = trigger * Math.min(pg.expectedUnits, PG_MAX_WIN);
  const overdriveRtp = surgeRtp + powerGridRtp;
  void OVERLAY_CHANCE;
  return {
    overlayDist: dist,
    triggerProb: trigger,
    oneInTrigger: 1 / trigger,
    surgeRtp,
    surgeProb,
    pg,
    powerGridRtp,
    overdriveRtp,
    combinedRtp: (baseRtp, stakePercent = 100) => (baseRtp + (stakePercent / 100) * overdriveRtp) / (1 + stakePercent / 100),
  };
}
