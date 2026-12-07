import type { Rng } from '../rng';
import { playRound, type RoundOptions, type RoundResult } from '../round';
import { drawOverlays, isPowerGrid, overlayCount, surgePay } from './overlays';
import { playPowerGrid, type PgResult, type PgScript } from './powerGrid';
import { overdriveStake } from './stake';

export interface OverdriveForce {
  /** Developer test: which reels receive an overlay. Replaces the random draw. */
  overlays?: boolean[];
  /** Developer test: scripted Power Grid pulses. Only used when five overlays are shown. */
  grid?: PgScript;
}

export interface OverdriveRoundOptions extends RoundOptions {
  force?: OverdriveForce;
}

/**
 * One paid spin with OVERDRIVE switched on.
 *
 * The base game is played exactly as it is with OVERDRIVE off (`playRound`, using the base stake), then OVERDRIVE
 * is decided on top of it: five independent overlay draws, a surge payout for 3 or 4 overlays, and a Power Grid
 * round for 5. OVERDRIVE draws never touch the base game's reel stops, so the two mathematics are independent.
 */
export interface OverdriveRoundResult {
  baseStake: number;
  odStake: number;
  totalStake: number;
  base: RoundResult;
  overlays: boolean[];
  overlayCount: number;
  surge: number;
  powerGrid: PgResult | null;
  /** Everything OVERDRIVE paid, on the extra stake. */
  odWin: number;
  /** Base-game win plus OVERDRIVE win: the gross amount returned for the whole spin. */
  totalWin: number;
  forced: string | null;
}

export function playOverdriveRound(rng: Rng, baseStake: number, opts: OverdriveRoundOptions = {}): OverdriveRoundResult {
  const base = playRound(rng, baseStake, opts);
  const odStake = overdriveStake(baseStake);
  const forced = opts.force?.overlays;
  const overlays = forced ? [...forced] : drawOverlays(rng);
  const count = overlayCount(overlays);
  const surge = surgePay(count, odStake);
  const powerGrid = isPowerGrid(overlays) ? playPowerGrid(rng, odStake, opts.force?.grid) : null;
  const odWin = surge + (powerGrid?.total ?? 0);
  const isForced = base.forced ?? (opts.force ? 'overdrive' : null);
  return {
    baseStake,
    odStake,
    totalStake: baseStake + odStake,
    base,
    overlays,
    overlayCount: count,
    surge,
    powerGrid,
    odWin,
    totalWin: base.totalWin + odWin,
    forced: isForced,
  };
}
