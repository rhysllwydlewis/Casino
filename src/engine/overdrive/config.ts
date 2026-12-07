/**
 * OVERDRIVE configuration. Every number the OVERDRIVE mathematics depends on lives here, separate from the
 * base game (`../config.ts`). Nothing is adjusted at runtime in response to player behaviour.
 *
 * Money is integer pence. Prizes are written in "units" of the OVERDRIVE stake (the extra stake, which today
 * equals the base stake) so that they scale with the stake exactly like the base game's pays do.
 */
import { REELS } from '../config';

/** The extra stake as a percentage of the selected base stake. 100 means the extra stake equals the base stake. */
export const OD_STAKE_PERCENT = 100;

/** Probability that each reel (left to right) receives an overlay on an eligible paid spin. */
export const OVERLAY_CHANCE: readonly number[] = [0.35, 0.35, 0.35, 0.35, 0.35];
export const OVERLAY_COUNT = REELS;

/**
 * Surge payouts for 3 and 4 overlays in one spin, in thousandths of the OVERDRIVE stake. These pay on the extra
 * stake only. They are a consolation that is entirely real: the overlays shown are the overlays awarded.
 * Set both to 0 to turn them off. 5 overlays pay no surge, they start Power Grid instead.
 */
export const SURGE_PERMILLE: Record<number, number> = { 3: 500, 4: 4000 };

// ---------------------------------------------------------------------------------------------------------
// OVERDRIVE: POWER GRID
// ---------------------------------------------------------------------------------------------------------
export const PG_REACTORS = 5;
/** Charge segments in each reactor. */
export const PG_SEGMENTS = 5;
/** Pulses available when the feature starts, and the number that every charging pulse restores. */
export const PG_PULSES = 3;
/** Hard maximum on the number of pulses in one Power Grid round. */
export const PG_MAX_PULSES = 12;

export type PgOutcome = 'none' | 'one' | 'two' | 'cash' | 'mult';
/**
 * Outcome of one pulse for one open (not yet fully charged) reactor. Weights are out of PG_WEIGHT_TOTAL.
 * `cash` and `mult` also add one charge segment, so every prize comes with visible charge.
 */
export const PG_OUTCOMES: readonly { id: PgOutcome; weight: number; segments: number }[] = [
  { id: 'none', weight: 640, segments: 0 },
  { id: 'one', weight: 150, segments: 1 },
  { id: 'two', weight: 30, segments: 2 },
  { id: 'cash', weight: 110, segments: 1 },
  { id: 'mult', weight: 70, segments: 1 },
];
export const PG_WEIGHT_TOTAL = PG_OUTCOMES.reduce((n, o) => n + o.weight, 0);

/** Cash awards in units of the OVERDRIVE stake (added to the reactor's accumulated prize). */
export const PG_CASH: readonly { weight: number; value: number }[] = [
  { weight: 30, value: 1 },
  { weight: 25, value: 2 },
  { weight: 18, value: 3 },
  { weight: 12, value: 5 },
  { weight: 8, value: 10 },
  { weight: 4, value: 20 },
  { weight: 2, value: 50 },
  { weight: 1, value: 100 },
];

/**
 * Multiplier steps. A reactor's multiplier is 1 + the sum of its steps. It is shown from the first step but is
 * only applied when that reactor reaches full charge (an overloaded reactor).
 */
export const PG_MULT: readonly { weight: number; value: number }[] = [
  { weight: 55, value: 1 },
  { weight: 30, value: 2 },
  { weight: 15, value: 3 },
];

/** Awarded in units when a reactor reaches full charge. */
export const PG_CORE_BONUS = 12;
/** Awarded in units when all five reactors reach full charge in one feature. */
export const PG_FULL_GRID = 1150;
/** Maximum fictional return of one Power Grid round, in units of the OVERDRIVE stake. */
export const PG_MAX_WIN = 5000;

export const sumWeights = (xs: readonly { weight: number }[]) => xs.reduce((n, x) => n + x.weight, 0);
export const meanOf = (xs: readonly { weight: number; value: number }[]) =>
  xs.reduce((n, x) => n + x.weight * x.value, 0) / sumWeights(xs);
