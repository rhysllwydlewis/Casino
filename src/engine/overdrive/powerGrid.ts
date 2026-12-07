import type { Rng } from '../rng';
import { pickWeighted } from '../rng';
import {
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
  type PgOutcome,
} from './config';

/** What one pulse did to one reactor. `locked` means the reactor was already fully charged and took no part. */
export interface ReactorPulse {
  outcome: PgOutcome | 'locked';
  /** Segments added (0, 1 or 2), already limited by the segments that were left. */
  segments: number;
  /** Cash units awarded by this pulse (0 unless outcome is `cash`). */
  cash: number;
  /** Multiplier step awarded by this pulse (0 unless outcome is `mult`). */
  mult: number;
  chargeAfter: number;
  /** True when this pulse took the reactor to full charge. */
  completed: boolean;
}

export interface PgPulse {
  /** 1-based pulse number. */
  n: number;
  pulsesLeftBefore: number;
  pulsesLeftAfter: number;
  reactors: ReactorPulse[];
  /** True when at least one open reactor gained a segment (this restores the pulses to PG_PULSES). */
  charged: boolean;
}

export interface ReactorFinal {
  index: number;
  charge: number;
  full: boolean;
  fullAtPulse: number | null;
  cashUnits: number;
  multSteps: number;
  /** 1 + multSteps. */
  multiplier: number;
  /** Multiplier that was actually applied (1 unless the reactor is full). */
  applied: number;
  coreBonusUnits: number;
  prizeUnits: number;
  /** Prize in pence before the maximum-win cap. */
  prize: number;
  /** Prize in pence actually paid (after the cap). */
  paid: number;
}

export interface PgResult {
  /** The OVERDRIVE stake in pence that every prize is measured in. */
  stake: number;
  pulses: PgPulse[];
  reactors: ReactorFinal[];
  fullGrid: boolean;
  fullGridAward: number;
  fullGridPaid: number;
  rawTotal: number;
  total: number;
  capped: boolean;
  forced: boolean;
}

export interface ScriptedReactor {
  outcome: PgOutcome;
  cash?: number;
  mult?: number;
}
/** Developer scripts: `pulses[n][reactor]`. Any pulse past the end of the script is a dead pulse. */
export interface PgScript {
  pulses: ScriptedReactor[][];
}

const outcomeSegments = (id: PgOutcome) => PG_OUTCOMES.find((o) => o.id === id)!.segments;
// Built once: the draws below run millions of times in the simulator.
const OUTCOME_ITEMS = PG_OUTCOMES.map((o) => ({ weight: o.weight, value: o.id }));

/** Reactor prize in units, from the accumulated parts. Pure, so it is used by the engine, tests and analysis. */
export function reactorPrizeUnits(cash: number, multSteps: number, full: boolean): { applied: number; prize: number } {
  const applied = full ? 1 + multSteps : 1;
  return { applied, prize: cash * applied + (full ? PG_CORE_BONUS : 0) };
}

/**
 * Plays one whole Power Grid round. Every pulse is decided here, before any animation. The rules:
 *  - five reactors with PG_SEGMENTS segments each, and PG_PULSES pulses to start
 *  - each pulse, every open reactor independently draws an outcome (none, +1, +2, cash +1, multiplier +1)
 *  - a pulse that adds a segment to at least one open reactor restores the pulses to PG_PULSES
 *  - a pulse that adds nothing uses one pulse up; at zero pulses the round ends
 *  - a full reactor locks. The round also ends when all five are full or after PG_MAX_PULSES pulses
 * The pulse number is the only thing the round remembers, so no probability ever changes.
 */
export function playPowerGrid(rng: Rng, stake: number, script?: PgScript): PgResult {
  const charge = new Array(PG_REACTORS).fill(0) as number[];
  const cash = new Array(PG_REACTORS).fill(0) as number[];
  const mult = new Array(PG_REACTORS).fill(0) as number[];
  const fullAt: (number | null)[] = new Array(PG_REACTORS).fill(null);
  const pulses: PgPulse[] = [];
  let left = PG_PULSES;

  while (left > 0 && pulses.length < PG_MAX_PULSES && charge.some((c) => c < PG_SEGMENTS)) {
    const n = pulses.length + 1;
    const scripted = script ? script.pulses[n - 1] : undefined;
    const reactors: ReactorPulse[] = [];
    let charged = false;
    for (let r = 0; r < PG_REACTORS; r++) {
      if (charge[r] >= PG_SEGMENTS) {
        reactors.push({ outcome: 'locked', segments: 0, cash: 0, mult: 0, chargeAfter: charge[r], completed: false });
        continue;
      }
      let outcome: PgOutcome;
      let cashUnits = 0;
      let multStep = 0;
      if (script) {
        const s = scripted?.[r];
        outcome = s?.outcome ?? 'none';
        if (outcome === 'cash') cashUnits = s?.cash ?? 1;
        if (outcome === 'mult') multStep = s?.mult ?? 1;
      } else {
        outcome = pickWeighted(rng, OUTCOME_ITEMS);
        if (outcome === 'cash') cashUnits = pickWeighted(rng, PG_CASH);
        if (outcome === 'mult') multStep = pickWeighted(rng, PG_MULT);
      }
      const add = Math.min(PG_SEGMENTS - charge[r], outcomeSegments(outcome));
      charge[r] += add;
      cash[r] += cashUnits;
      mult[r] += multStep;
      if (add > 0) charged = true;
      const completed = charge[r] >= PG_SEGMENTS;
      if (completed) fullAt[r] = n;
      reactors.push({ outcome, segments: add, cash: cashUnits, mult: multStep, chargeAfter: charge[r], completed });
    }
    const before = left;
    left = charged ? PG_PULSES : left - 1;
    pulses.push({ n, pulsesLeftBefore: before, pulsesLeftAfter: left, reactors, charged });
  }

  const finals: ReactorFinal[] = [];
  let raw = 0;
  for (let r = 0; r < PG_REACTORS; r++) {
    const full = charge[r] >= PG_SEGMENTS;
    const { applied, prize } = reactorPrizeUnits(cash[r], mult[r], full);
    const pence = Math.round(prize * stake);
    raw += pence;
    finals.push({
      index: r,
      charge: charge[r],
      full,
      fullAtPulse: fullAt[r],
      cashUnits: cash[r],
      multSteps: mult[r],
      multiplier: 1 + mult[r],
      applied,
      coreBonusUnits: full ? PG_CORE_BONUS : 0,
      prizeUnits: prize,
      prize: pence,
      paid: pence,
    });
  }
  const fullGrid = finals.every((f) => f.full);
  const fullGridAward = fullGrid ? PG_FULL_GRID * stake : 0;
  raw += fullGridAward;

  // Maximum win cap. The cut comes off the full-grid award first, then the last reactor backwards.
  const cap = PG_MAX_WIN * stake;
  let fullGridPaid = fullGridAward;
  let total = raw;
  let capped = false;
  if (raw > cap) {
    capped = true;
    let excess = raw - cap;
    const cutFg = Math.min(excess, fullGridPaid);
    fullGridPaid -= cutFg;
    excess -= cutFg;
    for (let i = finals.length - 1; i >= 0 && excess > 0; i--) {
      const cut = Math.min(excess, finals[i].paid);
      finals[i].paid -= cut;
      excess -= cut;
    }
    total = cap;
  }
  return { stake, pulses, reactors: finals, fullGrid, fullGridAward, fullGridPaid, rawTotal: raw, total, capped, forced: !!script };
}

export interface ReactorSnapshot {
  charge: number;
  cashUnits: number;
  multSteps: number;
  full: boolean;
  /** What the reactor is worth at this moment, in units of the stake. */
  worthUnits: number;
}

/** Replays the first `pulses` pulses of a result and returns each reactor's state. Used by the screen and the tests. */
export function snapshotAfter(result: PgResult, pulses: number): ReactorSnapshot[] {
  const charge = new Array(PG_REACTORS).fill(0) as number[];
  const cash = new Array(PG_REACTORS).fill(0) as number[];
  const mult = new Array(PG_REACTORS).fill(0) as number[];
  for (const p of result.pulses.slice(0, pulses)) {
    p.reactors.forEach((r, i) => {
      charge[i] = r.chargeAfter;
      cash[i] += r.cash;
      mult[i] += r.mult;
    });
  }
  return charge.map((c, i) => {
    const full = c >= PG_SEGMENTS;
    return { charge: c, cashUnits: cash[i], multSteps: mult[i], full, worthUnits: reactorPrizeUnits(cash[i], mult[i], full).prize };
  });
}
